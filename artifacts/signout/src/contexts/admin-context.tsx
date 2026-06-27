import { createContext, useContext, useState, useEffect, useCallback } from "react";

interface AdminContextType {
  isAdmin: boolean;
  isVerifying: boolean;
  login: (password: string) => Promise<boolean>;
  logout: () => void;
  getToken: () => string | null;
}

const AdminContext = createContext<AdminContextType>({
  isAdmin: false,
  isVerifying: true,
  login: async () => false,
  logout: () => {},
  getToken: () => null,
});

const STORAGE_KEY = "signout_admin_token";
const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

async function verifyToken(token: string): Promise<boolean> {
  try {
    const res = await fetch(`${BASE}/api/admin/verify`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await res.json();
    return !!data.valid;
  } catch {
    return false;
  }
}

export function AdminProvider({ children }: { children: React.ReactNode }) {
  const [isAdmin, setIsAdmin] = useState(false);
  const [isVerifying, setIsVerifying] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem(STORAGE_KEY);
    if (!token) {
      setIsVerifying(false);
      return;
    }
    verifyToken(token)
      .then((valid) => setIsAdmin(valid))
      .finally(() => setIsVerifying(false));
  }, []);

  const login = useCallback(async (password: string): Promise<boolean> => {
    try {
      const res = await fetch(`${BASE}/api/admin/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      if (!res.ok) return false;
      const { token } = await res.json();
      localStorage.setItem(STORAGE_KEY, token);
      setIsAdmin(true);
      return true;
    } catch {
      return false;
    }
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setIsAdmin(false);
  }, []);

  const getToken = useCallback(() => {
    return localStorage.getItem(STORAGE_KEY);
  }, []);

  return (
    <AdminContext.Provider value={{ isAdmin, isVerifying, login, logout, getToken }}>
      {children}
    </AdminContext.Provider>
  );
}

export function useAdmin() {
  return useContext(AdminContext);
}
