'use client';

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';

interface AuthUser {
  email: string;
  role: 'candidate' | 'recruiter';
}

interface AuthContextType {
  token: string | null;
  user: AuthUser | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  signup: (email: string, password: string, role: 'candidate' | 'recruiter') => Promise<void>;
  logout: () => void;
  apiFetch: <T = unknown>(path: string, options?: RequestInit) => Promise<T>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const API_BASE_URL = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000').replace(/\/+$/, '');

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const router = useRouter();

  useEffect(() => {
    // Hydrate auth state asynchronously after mount to avoid hydration mismatch
    const id = window.requestAnimationFrame(() => {
      const storedToken = localStorage.getItem('token');
      const storedEmail = localStorage.getItem('email');
      const storedRole = localStorage.getItem('role') as 'candidate' | 'recruiter' | null;

      if (storedToken && storedEmail && storedRole) {
        setToken(storedToken);
        setUser({ email: storedEmail, role: storedRole });
      }
      setLoading(false);
    });
    return () => window.cancelAnimationFrame(id);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('token');
    localStorage.removeItem('email');
    localStorage.removeItem('role');
    setToken(null);
    setUser(null);
    router.push('/');
  }, [router]);

  const login = useCallback(
    async (email: string, password: string) => {
      const res = await fetch(`${API_BASE_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      if (!res.ok) {
        const errorData = (await res.json().catch(() => ({}))) as { detail?: string };
        throw new Error(errorData.detail || 'Login failed. Please check your credentials.');
      }

      const data = (await res.json()) as {
        access_token: string;
        email: string;
        role: 'candidate' | 'recruiter';
      };
      localStorage.setItem('token', data.access_token);
      localStorage.setItem('email', data.email);
      localStorage.setItem('role', data.role);
      setToken(data.access_token);
      setUser({ email: data.email, role: data.role });

      if (data.role === 'recruiter') {
        router.push('/recruiter');
      } else {
        router.push('/candidate');
      }
    },
    [router]
  );

  const signup = useCallback(
    async (email: string, password: string, role: 'candidate' | 'recruiter') => {
      const res = await fetch(`${API_BASE_URL}/auth/signup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, role }),
      });

      if (!res.ok) {
        const errorData = (await res.json().catch(() => ({}))) as { detail?: string };
        throw new Error(errorData.detail || 'Signup failed. Email might already be taken.');
      }

      await login(email, password);
    },
    [login]
  );

  const apiFetch = useCallback(
    async <T = unknown,>(path: string, options: RequestInit = {}): Promise<T> => {
      const headers = new Headers(options.headers || {});
      const activeToken = token || (typeof window !== 'undefined' ? localStorage.getItem('token') : null);
      if (activeToken) {
        headers.set('Authorization', `Bearer ${activeToken}`);
      }

      if (!(options.body instanceof FormData) && !headers.has('Content-Type')) {
        headers.set('Content-Type', 'application/json');
      }

      const response = await fetch(`${API_BASE_URL}${path}`, {
        ...options,
        headers,
      });

      if (response.status === 401) {
        logout();
        throw new Error('Session expired. Please log in again.');
      }

      if (!response.ok) {
        const errorData = (await response.json().catch(() => ({}))) as { detail?: string };
        throw new Error(errorData.detail || `API request failed with status ${response.status}`);
      }

      return response.json() as Promise<T>;
    },
    [token, logout]
  );

  return (
    <AuthContext.Provider value={{ token, user, loading, login, signup, logout, apiFetch }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
