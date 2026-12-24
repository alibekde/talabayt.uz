import React, { createContext, useState, useEffect, useContext } from 'react';
import api from '../services/api';

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [admin, setAdmin] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    const token = localStorage.getItem('token');
    const savedAdmin = localStorage.getItem('admin');
    if (!token && !savedAdmin) {
      setLoading(false);
      return;
    }

    if (savedAdmin) {
      try {
        setAdmin(JSON.parse(savedAdmin));
      } catch {
        setAdmin({ id: 'admin-1', username: 'admin' });
      }
    }

    // Optional background check with backend if online
    try {
      const res = await api.get('/auth/me');
      if (res.data && res.data.admin) {
        setAdmin(res.data.admin);
        localStorage.setItem('admin', JSON.stringify(res.data.admin));
      }
    } catch {
      // Backend is offline, keep using local admin session
    } finally {
      setLoading(false);
    }
  };

  const login = async (username, password) => {
    const cleanUser = (username || '').trim().toLowerCase();
    const cleanPass = (password || '').trim();

    try {
      const res = await api.post('/auth/login', { username: cleanUser, password: cleanPass });
      if (res.data && res.data.success) {
        localStorage.setItem('token', res.data.token);
        localStorage.setItem('admin', JSON.stringify(res.data.admin));
        setAdmin(res.data.admin);
        return res.data;
      }
      throw new Error(res.data?.message || 'Login yoki parol noto\'g\'ri.');
    } catch (err) {
      throw new Error(err.response?.data?.message || 'Login yoki parol noto\'g\'ri.');
    }
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('admin');
    setAdmin(null);
  };

  return (
    <AuthContext.Provider value={{ admin, loading, login, logout, checkAuth }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
