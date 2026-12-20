import { createContext, useContext, useMemo, useState } from 'react';
import api from '../services/api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(sessionStorage.getItem('accessaudit-user') ?? 'null');
    } catch {
      return null;
    }
  });

  async function login(credentials) {
    const { data } = await api.post('/auth/login', credentials);
    sessionStorage.setItem('accessaudit-token', data.data.token);
    sessionStorage.setItem('accessaudit-user', JSON.stringify(data.data.user));
    setUser(data.data.user);
  }

  async function register(details) {
    const { data } = await api.post('/auth/register', details);
    sessionStorage.setItem('accessaudit-token', data.data.token);
    sessionStorage.setItem('accessaudit-user', JSON.stringify(data.data.user));
    setUser(data.data.user);
  }

  async function logout() {
    try {
      if (sessionStorage.getItem('accessaudit-token')) await api.post('/auth/logout');
    } finally {
      sessionStorage.removeItem('accessaudit-token');
      sessionStorage.removeItem('accessaudit-user');
      setUser(null);
    }
  }

  const value = useMemo(() => ({ user, login, register, logout, setUser }), [user]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider.');
  return context;
}
