import { create } from "zustand";

export const useUiStore = create((set) => ({
  isSidebarCollapsed: false,
  isMobileMenuOpen: false,
  isMobileSearchActive: false,
  activeTopTab: "music",

  toggleSidebar: () =>
    set((state) => ({ isSidebarCollapsed: !state.isSidebarCollapsed })),
  setMobileMenuOpen: (open) => set({ isMobileMenuOpen: Boolean(open) }),
  setMobileSearchActive: (active) => set({ isMobileSearchActive: Boolean(active) }),
  setActiveTopTab: (tab) => set({ activeTopTab: tab }),
}));
