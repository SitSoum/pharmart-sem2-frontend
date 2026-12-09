// Page guard (Next.js proxy, formerly middleware). It runs before a protected page loads.
//
// The API checks every request on its own; this only decides which pages a visitor may open.
// The token's signature and expiry are checked with JWT_SECRET (the backend's secret, set on
// the server only, never NEXT_PUBLIC_), so a hand-made cookie claiming "ADMIN" does not open
// the admin pages.
import { NextResponse } from "next/server";

const encoder = new TextEncoder();
let keyPromise = null;

function base64UrlToBytes(part) {
  const base64 = part.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(part.length / 4) * 4, "=");
  return Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
}

function hmacKey() {
  const secret = process.env.JWT_SECRET;
  if (!secret) return null;
  keyPromise ??= crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, [
    "verify",
  ]);
  return keyPromise;
}

// Claims of a valid, unexpired HS256 token; otherwise null.
async function verifiedClaims(token) {
  try {
    const [header, payload, signature] = token.split(".");
    if (!signature) return null;
    if (JSON.parse(new TextDecoder().decode(base64UrlToBytes(header))).alg !== "HS256") return null;

    const key = await hmacKey();
    if (!key) {
      console.error("proxy: JWT_SECRET is not set, so no signed-in page can open");
      return null;
    }
    const ok = await crypto.subtle.verify("HMAC", key, base64UrlToBytes(signature), encoder.encode(`${header}.${payload}`));
    if (!ok) return null;

    const claims = JSON.parse(new TextDecoder().decode(base64UrlToBytes(payload)));
    const now = Date.now() / 1000;
    if (claims.exp && claims.exp <= now) return null;
    if (claims.nbf && claims.nbf > now + 60) return null;
    return claims;
  } catch {
    return null;
  }
}

function toLogin(request) {
  const res = NextResponse.redirect(new URL("/login", request.url));
  res.cookies.delete("token"); // a bad or expired cookie would otherwise follow the user around
  return res;
}

const isOnboarded = (claims) =>
  claims.role === "ADMIN" || [true, 1, "1", "true"].includes(claims.onboarding);

function homeFor(role) {
  if (role === "OWNER") return "/owner/dashboard";
  if (role === "ADMIN") return "/admin/dashboard";
  return "/";
}

// Pages each role may open; a signed-in user with another role goes to their own home page.
const AREAS = [
  { prefix: "/owner", role: "OWNER" },
  { prefix: "/admin", role: "ADMIN" },
  { prefix: "/user", role: "CUSTOMER" },
  { prefix: "/customer", role: "CUSTOMER" },
];

export async function proxy(request) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get("token")?.value;
  const claims = token ? await verifiedClaims(token) : null;

  // Sign-in pages: a signed-in, onboarded user has nothing to do there.
  if (pathname === "/login" || pathname === "/admin_login") {
    return claims && isOnboarded(claims)
      ? NextResponse.redirect(new URL(homeFor(claims.role), request.url))
      : NextResponse.next();
  }

  // Registration and onboarding work with or without a token (the onboarding steps send one).
  if (pathname.startsWith("/registration")) return NextResponse.next();

  const area = AREAS.find((a) => pathname === a.prefix || pathname.startsWith(a.prefix + "/"));
  if (!area) return NextResponse.next();

  if (!claims) return toLogin(request);
  // Not onboarded yet. Customers finish on their account page, and saving it does not issue a
  // new token, so this claim can be stale for them: let them through; the header sends a
  // customer who has not finished to /user/account using the live account data. Owners get a
  // new token when they submit eKYC; "/" lets the header open their onboarding steps.
  if (!isOnboarded(claims) && claims.role !== "CUSTOMER") {
    return NextResponse.redirect(new URL("/", request.url));
  }
  if (claims.role !== area.role) return NextResponse.redirect(new URL(homeFor(claims.role), request.url));

  // An owner whose eKYC is not approved can only open the dashboard, which shows the eKYC steps.
  if (area.role === "OWNER" && claims.ekyc_status !== "approved" && pathname !== "/owner/dashboard") {
    const url = new URL("/owner/dashboard", request.url);
    url.searchParams.set("error", "ekyc_unapproved");
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/owner/:path*",
    "/admin/:path*",
    "/user/:path*",
    "/customer/:path*",
    "/login",
    "/admin_login",
  ],
};
