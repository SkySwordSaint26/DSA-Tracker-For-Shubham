import React, { createContext, useContext, useState, useEffect } from 'react';
import { authApi } from '../api/auth';

interface AuthContextType {
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (credentials: any) => Promise<void>;
  register: (credentials: any) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [token, setToken] = useState<string | null>(localStorage.getItem('dsa_token'));
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    setToken(localStorage.getItem('dsa_token'));
    setIsLoading(false);
  }, []);

  const login = async (credentials: any) => {
    const data = await authApi.login(credentials);
    localStorage.setItem('dsa_token', data.token);
    setToken(data.token);
  };

  const register = async (credentials: any) => {
    const data = await authApi.register(credentials);
    localStorage.setItem('dsa_token', data.token);
    setToken(data.token);
  };

  const logout = () => {
    localStorage.removeItem('dsa_token');
    setToken(null);
  };

  return (
    <AuthContext.Provider value={{ token, isAuthenticated: !!token, isLoading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
};
