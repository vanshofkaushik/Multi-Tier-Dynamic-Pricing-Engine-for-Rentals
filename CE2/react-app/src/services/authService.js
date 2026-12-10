/**
 * DynamicRent - Session & Token Storage Service
 * Preserves the exact sessionStorage keys ('currentUser' and 'token') used across the platform.
 */

const CURRENT_USER_KEY = 'currentUser';
const TOKEN_KEY = 'token';

export const AuthService = {
  getCurrentUser() {
    try {
      const raw = sessionStorage.getItem(CURRENT_USER_KEY);
      if (!raw) return null;
      const user = JSON.parse(raw);
      if (!user || typeof user !== 'object' || !user.role || !user.email) {
        sessionStorage.removeItem(CURRENT_USER_KEY);
        return null;
      }
      return user;
    } catch {
      sessionStorage.removeItem(CURRENT_USER_KEY);
      return null;
    }
  },

  getToken() {
    try {
      const token = sessionStorage.getItem(TOKEN_KEY);
      if (token) return token;
      const user = this.getCurrentUser();
      if (user && user.token) return user.token;
    } catch {
      // Ignore storage access errors
    }
    return null;
  },

  setSession(user, token) {
    try {
      if (token) {
        sessionStorage.setItem(TOKEN_KEY, token);
      }
      if (user) {
        const sessionUser = {
          id: user.id || user._id,
          _id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          token: token || user.token
        };
        sessionStorage.setItem(CURRENT_USER_KEY, JSON.stringify(sessionUser));
        return sessionUser;
      }
    } catch (err) {
      console.error('[AuthService] Failed to persist session:', err);
    }
    return user;
  },

  clearSession() {
    try {
      sessionStorage.removeItem(CURRENT_USER_KEY);
      sessionStorage.removeItem(TOKEN_KEY);
    } catch {
      // Ignore storage errors
    }
  }
};

export default AuthService;

