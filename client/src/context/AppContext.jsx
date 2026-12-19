import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from '../api/client';

/* ---------------- Site settings (public) ---------------- */
const SiteCtx = createContext(null);

export function SiteProvider({ children }) {
  const [settings, setSettings] = useState(null);
  const [services, setServices] = useState([]);
  const [categories, setCategories] = useState([]);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    try {
      const [s, sv, c] = await Promise.all([api.get('/settings'), api.get('/services'), api.get('/categories')]);
      setSettings(s.data.settings);
      setServices(sv.data.services);
      setCategories(c.data.categories);
      setError(null);
    } catch (e) {
      setError(e);
      setSettings((prev) => prev || {}); // render the site shell even if the API is down
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <SiteCtx.Provider value={{ settings, services, categories, reload: load, error }}>{children}</SiteCtx.Provider>
  );
}
export const useSite = () => useContext(SiteCtx);

/* ---------------- Admin auth ---------------- */
const AuthCtx = createContext(null);

export function AuthProvider({ children }) {
  const [admin, setAdmin] = useState(null);
  const [checking, setChecking] = useState(true);

  const check = useCallback(async () => {
    try {
      const { data } = await api.get('/auth/me');
      setAdmin(data.admin);
    } catch {
      setAdmin(null);
    } finally {
      setChecking(false);
    }
  }, []);

  const login = async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password });
    setAdmin(data.admin);
  };
  const logout = async () => {
    await api.post('/auth/logout').catch(() => {});
    setAdmin(null);
  };

  return <AuthCtx.Provider value={{ admin, checking, check, login, logout }}>{children}</AuthCtx.Provider>;
}
export const useAuth = () => useContext(AuthCtx);
