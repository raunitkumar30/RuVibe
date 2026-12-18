import { create } from "zustand";

export const useAuthSessionStore = create((set) => ({
  isHydrated: false,
  authModalOpen: false,
  authModalTab: "login",

  setHydrated: (hydrated) => set({ isHydrated: Boolean(hydrated) }),
  openAuthModal: (tab = "login") => set({ authModalOpen: true, authModalTab: tab }),
  closeAuthModal: () => set({ authModalOpen: false }),
}));
