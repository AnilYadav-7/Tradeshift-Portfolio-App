// src/contexts/AuthContext.js
import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { userAPI } from "../services/api";

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const storedUser = useMemo(() => {
    try {
      const raw = localStorage.getItem("user");
      return raw ? JSON.parse(raw) : null;
    } catch (error) {
      console.error("Failed to parse stored user", error);
      localStorage.removeItem("user");
      return null;
    }
  }, []);

  const [user, setUserState] = useState(storedUser);
  const [jwt, setJwt] = useState(localStorage.getItem("jwt") || null);
  const [loading, setLoading] = useState(true);

  const persistUser = (profile) => {
    setUserState(profile ?? null);
    if (profile) {
      localStorage.setItem("user", JSON.stringify(profile));
    } else {
      localStorage.removeItem("user");
    }
  };

  // ==============================
  // Load user profile on refresh if JWT exists
  // ==============================
  useEffect(() => {
    const fetchUser = async () => {
      if (!jwt) {
        setLoading(false);
        return;
      }
      try {
        const profile = await userAPI.getProfile();
        persistUser(profile);
      } catch (err) {
        console.error("❌ Failed to fetch profile", err);
        localStorage.removeItem("jwt");
        setJwt(null);
        persistUser(null);
      } finally {
        setLoading(false);
      }
    };
    fetchUser();
  }, [jwt]);

  // ==============================
  // SIGNUP
  // ==============================
  const signup = async (formData) => {
    try {
      const res = await fetch("http://localhost:8081/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        return { success: false, message: err.message || "Signup failed" };
      }

      const data = await res.json();

      if (data.jwt) {
        localStorage.setItem("jwt", data.jwt);
        setJwt(data.jwt);
        // Wait for interceptor update before fetching profile
        await new Promise((r) => setTimeout(r, 100));
        const profile = await userAPI.getProfile();
        persistUser(profile);
      }

      return { success: true, message: data.message || "Signup successful" };
    } catch (err) {
      console.error("Signup error:", err);
      return { success: false, message: err.message || "Signup failed" };
    }
  };

  // ==============================
  // LOGIN
  // ==============================
  const login = async (credentials) => {
    try {
      const res = await fetch("http://localhost:8081/auth/signin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(credentials),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        const message = err.message || "Login failed";
        return {
          success: false,
          error: message,
          inactive: res.status === 401 && message?.toLowerCase().includes("inactive"),
        };
      }

      const data = await res.json();

      // 2FA login flow
      if (data.twoFactorAuthEnabled || data.requires2FA) {
        return { success: true, requires2FA: true, session: data.session };
      }

      // Normal login
      if (data.jwt) {
        localStorage.setItem("jwt", data.jwt);
        setJwt(data.jwt);
        await new Promise((r) => setTimeout(r, 100));
        const profile = await userAPI.getProfile();
        persistUser(profile);
        return { success: true };
      }

      return { success: false, error: "Unexpected response from server" };
    } catch (error) {
      console.error("Login error:", error);
      return { success: false, error: error.message || "Login failed" };
    }
  };

  // ==============================
  // VERIFY 2FA OTP (after login)
  // ==============================
  const verify2FA = async (otp, session) => {
    try {
      const res = await fetch(
        `http://localhost:8081/auth/verify-signin-otp/${otp}?id=${session}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
        }
      );

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        return { success: false, error: err.message || "Invalid OTP" };
      }

      const data = await res.json();

      if (data.jwt) {
        localStorage.setItem("jwt", data.jwt);
        setJwt(data.jwt);
        // wait a bit for JWT sync before fetching profile
        await new Promise((r) => setTimeout(r, 100));
        try {
          const profile = await userAPI.getProfile();
        persistUser(profile);
        } catch (err) {
          console.warn("Failed to fetch user after OTP verify", err);
        }
        return { success: true };
      }

      return { success: false, error: "Missing token in response" };
    } catch (error) {
      console.error("2FA verify failed:", error);
      return { success: false, error: error.message || "Verification failed" };
    }
  };

  // ==============================
  // REFRESH PROFILE
  // ==============================
  const refreshProfile = async () => {
    try {
      const updated = await userAPI.getProfile();
      persistUser(updated);
      return updated;
    } catch (err) {
      console.error("Failed to refresh profile", err);
    }
  };

  // ==============================
  // LOGOUT
  // ==============================
  const logout = () => {
    localStorage.removeItem("jwt");
    localStorage.removeItem("user");
    setJwt(null);
    persistUser(null);
  };

  // ==============================
  // CONTEXT PROVIDER
  // ==============================
  return (
    <AuthContext.Provider
      value={{
        user,
        jwt,
        signup,
        login,
        logout,
        verify2FA,
        refreshProfile,
        loading,
        setUser: persistUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
