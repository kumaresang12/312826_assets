import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { UserPublic, LoginResponse } from "../types";

interface AuthContextValue {
  user: UserPublic | null;
  token: string | null;
  login: (response: LoginResponse) => void;
  logout: () => void;
  isAuthenticated: boolean;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserPublic | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Load from session storage on mount
    const storedToken = sessionStorage.getItem("srt_token");
    const storedUser = sessionStorage.getItem("srt_user");
    
    if (storedToken && storedUser) {
      try {
        setToken(storedToken);
        setUser(JSON.parse(storedUser));
      } catch {
        sessionStorage.removeItem("srt_token");
        sessionStorage.removeItem("srt_user");
      }
    }
    setIsLoading(false);
  }, []);

  const login = (response: LoginResponse) => {
    sessionStorage.setItem("srt_token", response.token);
    sessionStorage.setItem("srt_user", JSON.stringify(response.user));
    setToken(response.token);
    setUser(response.user);
  };

  const logout = () => {
    sessionStorage.removeItem("srt_token");
    sessionStorage.removeItem("srt_user");
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        login,
        logout,
        isAuthenticated: !!token,
        isLoading,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return context;
}
