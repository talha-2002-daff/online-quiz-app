import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import api, { TOKEN_KEY, setUnauthorizedHandler } from "../api/client.js";

const AuthContext = createContext(null);

const SESSION_EXPIRED = "Your session has expired. Please log in again.";
const SESSION_INVALID = "Your session is no longer valid. Please log in again.";

function getTokenExpiry(token) {
  try {
    const payload = JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
    return payload.exp * 1000;
  } catch {
    return 0;
  }
}

function clearStoredSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem("quiz_user");
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [status, setStatus] = useState(function initialStatus() {
    return localStorage.getItem(TOKEN_KEY) ? "checking" : "ready";
  });
  const [notice, setNotice] = useState("");
  const sessionChecked = useRef(false);

  const endSession = useCallback(function endSession(message) {
    if (!localStorage.getItem(TOKEN_KEY)) return;
    clearStoredSession();
    setUser(null);
    setNotice(message);
  }, []);

  useEffect(
    function registerUnauthorizedHandler() {
      setUnauthorizedHandler(function onUnauthorized(code) {
        endSession(code === "TOKEN_EXPIRED" ? SESSION_EXPIRED : SESSION_INVALID);
      });
      return function unregister() {
        setUnauthorizedHandler(null);
      };
    },
    [endSession]
  );

  const checkSession = useCallback(async function checkSession() {
    if (!localStorage.getItem(TOKEN_KEY)) {
      setStatus("ready");
      return;
    }
    setStatus("checking");
    try {
      const { data } = await api.get("/auth/me");
      setUser(data.user);
      setStatus("ready");
    } catch (error) {
      setStatus(error.response?.status === 401 ? "ready" : "error");
    }
  }, []);

  useEffect(
    function checkSessionOnLoad() {
      if (sessionChecked.current) return;
      sessionChecked.current = true;
      checkSession();
    },
    [checkSession]
  );

  useEffect(
    function scheduleAutoLogout() {
      if (!user) return;
      const remaining = getTokenExpiry(localStorage.getItem(TOKEN_KEY)) - Date.now();
      const timer = setTimeout(function expireSession() {
        endSession(SESSION_EXPIRED);
      }, Math.max(remaining, 0));
      return function cancelAutoLogout() {
        clearTimeout(timer);
      };
    },
    [user, endSession]
  );

  function saveSession(data) {
    localStorage.setItem(TOKEN_KEY, data.token);
    setNotice("");
    setUser(data.user);
    return data.user;
  }

  async function login(email, password) {
    const { data } = await api.post("/auth/login", { email, password });
    return saveSession(data);
  }

  async function register(name, email, password) {
    const { data } = await api.post("/auth/register", { name, email, password });
    return saveSession(data);
  }

  function logout() {
    clearStoredSession();
    setUser(null);
    setStatus("ready");
    setNotice("You have been logged out.");
  }

  return (
    <AuthContext.Provider
      value={{ user, status, notice, login, register, logout, retrySessionCheck: checkSession }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}

export function homePathFor(user) {
  if (user?.role === "teacher") return "/teacher";
  if (user?.role === "student") return "/student";
  return "/login";
}
