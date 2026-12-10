import { createContext, useCallback, useEffect, useMemo, useState } from 'react';
import ApiClient, { setUnauthorizedHandler } from '../services/api';
import AuthService from '../services/authService';

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => AuthService.getCurrentUser());
  const [token, setToken] = useState(() => AuthService.getToken());

  const logout = useCallback(() => {
    AuthService.clearSession();
    setUser(null);
    setToken(null);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      AuthService.clearSession();
      setUser(null);
      setToken(null);
    });
    return () => setUnauthorizedHandler(null);
  }, []);

  const login = useCallback(async ({ email, password, role }) => {
    const response = await ApiClient.login({ email, password, role });
    if (!response || !response.success || !response.user) {
      throw new Error(
        (response && response.message) || 'Invalid email, password or role.'
      );
    }

    const sessionUser = AuthService.setSession(response.user, response.token);
    setUser(sessionUser);
    setToken(response.token);
    return sessionUser;
  }, []);

  const register = useCallback(async ({ name, email, password, role }) => {
    const response = await ApiClient.register({ name, email, password, role });
    return response;
  }, []);

  const value = useMemo(
    () => ({
      user,
      token,
      isAuthenticated: Boolean(user && token),
      login,
      register,
      logout
    }),
    [user, token, login, register, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

