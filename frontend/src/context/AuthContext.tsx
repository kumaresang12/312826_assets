import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from 'react';
import type { AuthUser, LoginCredentials } from '../types';
import { login as apiLogin, logout as apiLogout, getCurrentUser, switchRole as apiSwitchRole } from '../api-client';

interface AuthContextType {
  user: AuthUser | null;
  isLoading: boolean;
  login: (credentials: LoginCredentials) => Promise<void>;
  logout: () => Promise<void>;
  switchRole: (role: 'teacher' | 'admin') => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      getCurrentUser()
        .then(response => {
          setUser(response.data);
        })
        .catch(() => {
          localStorage.removeItem('token');
        })
        .finally(() => {
          setIsLoading(false);
        });
    } else {
      setIsLoading(false);
    }
  }, []);

  const login = useCallback(async (credentials: LoginCredentials) => {
    const response = await apiLogin(credentials);
    localStorage.setItem('token', response.token);
    const userResponse = await getCurrentUser();
    setUser(userResponse.data);
  }, []);

  const logout = useCallback(async () => {
    await apiLogout();
    localStorage.removeItem('token');
    setUser(null);
  }, []);

  const switchRole = useCallback(async (role: 'teacher' | 'admin') => {
    await apiSwitchRole(role);
    const userResponse = await getCurrentUser();
    setUser(userResponse.data);
  }, []);

  return (
    <AuthContext.Provider value={{ user, isLoading, login, logout, switchRole }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
