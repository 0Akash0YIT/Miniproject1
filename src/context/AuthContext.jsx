import {
  useState,
} from "react";
import { AuthContext } from "./authContext";

const clearAuthStorage = () => {
  localStorage.removeItem("token");
  localStorage.removeItem("user");

  sessionStorage.removeItem("token");
  sessionStorage.removeItem("user");
};

const getStoredUser = () => {
  try {
    const token =
      localStorage.getItem("token") ||
      sessionStorage.getItem("token");

    const user =
      localStorage.getItem("user") ||
      sessionStorage.getItem("user");

    if (!token || !user) {
      clearAuthStorage();
      return null;
    }

    return JSON.parse(user);
  } catch {
    clearAuthStorage();
    return null;
  }
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(getStoredUser);

  const login = (userData, token, remember) => {
    const storage = remember
      ? localStorage
      : sessionStorage;

    const otherStorage = remember
      ? sessionStorage
      : localStorage;

    otherStorage.removeItem("token");
    otherStorage.removeItem("user");

    storage.setItem("token", token);
    storage.setItem("user", JSON.stringify(userData));

    setUser(userData);
  };

  const logout = () => {
    clearAuthStorage();
    setUser(null);
  };

  const isAuthenticated = Boolean(user);

  return (
    <AuthContext.Provider
      value={{
        user,
        login,
        logout,
        isAuthenticated,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
