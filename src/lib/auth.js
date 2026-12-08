// One place to read, save and clear the login token in the browser.
//
// The token is kept in localStorage (sent by axios as a Bearer header) and in a cookie
// (read by src/proxy.js to guard pages). Both are set and cleared together here.

const TOKEN_KEY = "token";
const STORED_KEYS = ["token", "role", "user", "pending_token"];

// JWTs use base64url ("-" and "_", no padding), which atob() alone cannot read.
export function decodeJwt(token) {
  try {
    const part = token.split(".")[1];
    const base64 = part.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(part.length / 4) * 4, "=");
    const json = decodeURIComponent(
      Array.from(atob(base64), (c) => "%" + c.charCodeAt(0).toString(16).padStart(2, "0")).join(""),
    );
    return JSON.parse(json);
  } catch {
    return null;
  }
}

export function getToken() {
  return typeof window === "undefined" ? null : localStorage.getItem(TOKEN_KEY);
}

// Claims of the stored token, or null when there is none or it has expired.
export function getClaims() {
  const token = getToken();
  const claims = token ? decodeJwt(token) : null;
  if (!claims || (claims.exp && claims.exp * 1000 <= Date.now())) return null;
  return claims;
}

export function setToken(token) {
  localStorage.setItem(TOKEN_KEY, token);
  const exp = decodeJwt(token)?.exp;
  const maxAge = exp ? Math.max(0, Math.floor(exp - Date.now() / 1000)) : 60 * 60 * 24 * 7;
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${TOKEN_KEY}=${token}; Path=/; Max-Age=${maxAge}; SameSite=Lax${secure}`;
}

export function clearToken() {
  if (typeof window === "undefined") return;
  STORED_KEYS.forEach((key) => localStorage.removeItem(key));
  document.cookie = `${TOKEN_KEY}=; Path=/; Max-Age=0; SameSite=Lax`;
}
