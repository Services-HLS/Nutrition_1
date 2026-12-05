import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import * as api from '../services/api.js';

const SESSION_KEY = 'nutrient_auth_user';

const AuthContext = createContext(null);

function readStoredUser() {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function writeStoredUser(user) {
  if (user) {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(user));
  } else {
    sessionStorage.removeItem(SESSION_KEY);
  }
}

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null);
  const [booting, setBooting] = useState(true);

  useEffect(() => {
    const syncUser = api.getCurrentUserSync();
    const stored = readStoredUser();

    if (syncUser) {
      setCurrentUser(syncUser);
      writeStoredUser(syncUser);
    } else if (stored) {
      // Session storage alone is not enough — clear stale client copy
      writeStoredUser(null);
      setCurrentUser(null);
    }

    setBooting(false);
  }, []);

  const login = useCallback(async (email, password) => {
    const res = await api.login(email, password);
    if (res.error) {
      return { ok: false, error: res.error };
    }
    const user = res.data.user;
    setCurrentUser(user);
    writeStoredUser(user);
    return { ok: true, user, token: res.data.token };
  }, []);

  const logout = useCallback(async () => {
    await api.logout();
    setCurrentUser(null);
    writeStoredUser(null);
  }, []);

  const value = useMemo(
    () => ({
      currentUser,
      role: currentUser?.role ?? null,
      isAuthenticated: Boolean(currentUser),
      booting,
      login,
      logout,
    }),
    [currentUser, booting, login, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}

export default AuthContext;
