import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { setTokenGetter } from "../api.js";

const STORAGE_KEY = "airbnb_auth";
const AuthContext = createContext(null);

// Reads the expiry time (in milliseconds) from the login token
const tokenExpiry = (token) => {
  try {
    const payload = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(atob(payload)).exp * 1000;
  } catch {
    return 0;
  }
};

// The login is kept in sessionStorage: it survives page refreshes but ends when
// the browser tab is closed. An expired login is never restored.
const loadStored = () => {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;

    const stored = JSON.parse(raw);

    if (!stored.token || !stored.user || tokenExpiry(stored.token) <= Date.now()) {
      sessionStorage.removeItem(STORAGE_KEY);
      return null;
    }

    return stored;
  } catch {
    return null;
  }
};

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(loadStored);
  const tokenRef = useRef(auth ? auth.token : null);

  useEffect(() => {
    tokenRef.current = auth ? auth.token : null;
  }, [auth]);

  useEffect(() => {
    setTokenGetter(() => tokenRef.current);
  }, []);

  const login = useCallback((token, user) => {
    const next = { token, user };
    tokenRef.current = token;
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    setAuth(next);
  }, []);

  const logout = useCallback(() => {
    tokenRef.current = null;
    sessionStorage.removeItem(STORAGE_KEY);
    setAuth(null);
  }, []);

  // The API helper announces a rejected token (expired or invalid)
  useEffect(() => {
    window.addEventListener("airbnb:unauthorized", logout);
    return () => window.removeEventListener("airbnb:unauthorized", logout);
  }, [logout]);

  const value = useMemo(
    () => ({
      auth,
      user: auth ? auth.user : null,
      token: auth ? auth.token : null,
      role: auth ? auth.user.role : null,
      login,
      logout
    }),
    [auth, login, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
