"use client";

import { createContext, useContext, useEffect, useState } from "react";
import api from "@/lib/axios";
import { clearToken, decodeJwt, getClaims, getToken, setToken } from "@/lib/auth";


const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(null);
  const [loading, setLoading] = useState(true);

  // =========================
  // FETCH AUTH
  // =========================
  const fetchAuth = async () => {
    const token = getToken();
    // The role comes from the token itself, so every sign-in path (OTP, Google, admin) is covered.
    const role = getClaims()?.role ?? null;

    if (!token) {
      setAuth(null);
      setLoading(false);
      return;
    }

    try {
      let res;

      // ADMIN
      if (role === "ADMIN") {
        res = await api.get("/admin/me");

        setAuth({
          user: res.data.admin,
          role: "ADMIN",
          displayName: res.data.admin?.admin_name,
        });
      }

      // CUSTOMER / OWNER
      else {
        res = await api.get("/get_user_info");

        setAuth({
          user: res.data.user,
          customer: res.data.customer,
          owner: res.data.owner,
          role: res.data.role,
          profile: res.data.profile,
          address: res.data.address,
          displayName: res.data.display_name,
          email: res.data.email,
          phone: res.data.phone,
        });


        // =========================
// AUTO REFRESH TOKEN IF EKYC CHANGED
// =========================
if (res.data.role === "OWNER") {

  const tokenStatus = decodeJwt(getToken())?.ekyc_status ?? null;
  const dbStatus = res.data.profile?.status ?? null;

  // eKYC status changed in the database since this token was issued
  if (tokenStatus !== dbStatus) {
    const refreshRes = await api.post("/refresh-token");
    setToken(refreshRes.data.token);
  }
}
      }
    } catch (err) {
      console.error("Auth error:", err);

      // Only an expired or rejected token signs the user out; a network error or a 500 keeps the session.
      if (err.response?.status === 401) {
        clearToken();
        setAuth(null);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAuth();
  }, []);

  return (
    <AuthContext.Provider
      value={{
        ...auth,
        loading,
        refreshAuth: fetchAuth,
        setAuth,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}