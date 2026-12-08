import { create } from 'zustand';
import { setAccessToken } from '../lib/api';

export const useAuthStore = create((set) => ({
  user: null,
  isAuthenticated: false,
  pendingChallenge: null,

  setSession: ({ accessToken, user }) => {
    setAccessToken(accessToken);
    set({
      user,
      isAuthenticated: Boolean(accessToken && user),
    });
  },

  setPendingChallenge: (challenge) => set({ pendingChallenge: challenge }),

  clearSession: () => {
    setAccessToken(null);
    set({
      user: null,
      isAuthenticated: false,
      pendingChallenge: null,
    });
  },
}));
