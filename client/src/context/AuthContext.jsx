
import { createContext, useContext, useEffect, useState } from "react";
import API from "../api/axios";
import {
  clearStoredAuth,
  isValidLoginResponse,
  readStoredUser
} from "../utils/auth";

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(readStoredUser);

  useEffect(() => {
    const handleExpiredSession = () => setUser(null);

    window.addEventListener("auth:expired", handleExpiredSession);
    return () => window.removeEventListener("auth:expired", handleExpiredSession);
  }, []);

  const login = async (email, password) => {
    const response = await API.post("/auth/login", {
      email,
      password
    });

    const { token, user } = response.data;

    if (!isValidLoginResponse(token, user)) {
      clearStoredAuth();
      setUser(null);
      throw new Error("The server returned an invalid login session.");
    }

    try {
      localStorage.setItem("token", token);
      localStorage.setItem("user", JSON.stringify(user));
    } catch {
      clearStoredAuth();
      setUser(null);
      throw new Error("Unable to save your login session in this browser.");
    }

    setUser(user);

    return user;
  };

  const logout = () => {
    clearStoredAuth();
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
