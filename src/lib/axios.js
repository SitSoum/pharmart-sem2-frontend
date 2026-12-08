import axios from "axios";
import toast from "react-hot-toast";
import { clearToken, getToken } from "@/lib/auth";

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL,
  timeout: 30000,
  headers: {
    Accept: "application/json",
  },
});

api.interceptors.request.use((config) => {
  const token = getToken();

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

let isHandling401 = false;

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const sentToken = Boolean(error.config?.headers?.Authorization);

    // A 401 on a request that carried a token means the session ended: clear it everywhere
    // (localStorage and the cookie the page guard reads) and go to the sign-in page once.
    // A 401 without a token is a signed-out visitor; the caller handles it and the page stays.
    if (status === 401 && sentToken && !isHandling401) {
      isHandling401 = true;
      clearToken();

      if (typeof window !== "undefined") {
        toast.error("Your session has ended. Please sign in again.");
        window.location.href = "/login";
      }

      setTimeout(() => {
        isHandling401 = false;
      }, 2000);
    }

    return Promise.reject(error);
  }
);

export default api;
