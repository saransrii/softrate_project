import { createContext, useContext, useEffect, useState } from 'react';
import { authApi } from '../services/blogService';
import { setAccessToken, setUnauthorizedHandler } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      setUser(null);
      setAccessToken(null);
    });

    let active = true;
    (async () => {
      try {
        const data = await authApi.refresh();
        if (active && data?.accessToken) {
          setAccessToken(data.accessToken);
          setUser(data.user);
        }
      } catch (_err) {
        if (active) {
          setAccessToken(null);
          setUser(null);
        }
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  async function login(email, password) {
    const data = await authApi.login({ email, password });
    if (!data?.accessToken || !data?.user) {
      throw new Error('Backend API not connected. Please set VITE_API_BASE_URL to your live server URL.');
    }
    setAccessToken(data.accessToken);
    setUser(data.user);
    return data.user;
  }

  async function logout() {
    try {
      await authApi.logout();
    } finally {
      setAccessToken(null);
      setUser(null);
    }
  }

  return (
    <AuthContext.Provider value={{ user, loading, isAuthenticated: Boolean(user), login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
