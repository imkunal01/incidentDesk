import { createContext, useContext, useEffect, useState } from "react";
import { apiRequest } from "../api/client.js";

const TOKEN_KEY = "incidentdesk_token";
const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => window.localStorage.getItem(TOKEN_KEY));
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(Boolean(token));
  const [error, setError] = useState("");

  useEffect(() => {
    if (!token) {
      setIsLoading(false);
      return undefined;
    }

    let active = true;
    setIsLoading(true);
    apiRequest("/auth/me")
      .then(({ user: currentUser }) => {
        if (active) {
          setUser(currentUser);
          setError("");
        }
      })
      .catch((requestError) => {
        if (!active) {
          return;
        }
        if (requestError.status === 401) {
          window.localStorage.removeItem(TOKEN_KEY);
          setToken(null);
          setUser(null);
          setError("");
        } else {
          setError(requestError.message);
        }
      })
      .finally(() => {
        if (active) {
          setIsLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [token]);

  async function authenticate(path, credentials) {
    const result = await apiRequest(path, {
      method: "POST",
      body: credentials,
      authenticated: false,
    });
    window.localStorage.setItem(TOKEN_KEY, result.token);
    setToken(result.token);
    setUser(result.user);
    setError("");
    return result.user;
  }

  function login(credentials) {
    return authenticate("/auth/login", credentials);
  }

  function signup(details) {
    return authenticate("/auth/register", details);
  }

  function logout() {
    window.localStorage.removeItem(TOKEN_KEY);
    setToken(null);
    setUser(null);
    setError("");
  }

  return (
    <AuthContext.Provider
      value={{ user, isLoading, error, login, signup, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider.");
  }
  return context;
}
