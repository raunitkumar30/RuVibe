import { apiClient } from "./client";

export const authApi = {
  async getMe() {
    const { data } = await apiClient.get("/auth/me");
    return data.user;
  },

  async login(payload) {
    const { data } = await apiClient.post("/auth/login", payload);
    return data;
  },

  async register(payload) {
    const { data } = await apiClient.post("/auth/register", payload);
    return data;
  },

  async googleLogin(credential) {
    const { data } = await apiClient.post("/auth/google", { credential });
    return data;
  },

  async logout() {
    const { data } = await apiClient.post("/auth/logout");
    return data;
  },

  async updateProfile(payload) {
    const { data } = await apiClient.patch("/auth/profile", payload);
    return data;
  },

  async updatePreferences(payload) {
    const { data } = await apiClient.patch("/auth/preferences", payload);
    return data;
  },

  async becomeArtist() {
    const { data } = await apiClient.patch("/auth/become-artist");
    return data;
  },

  async forgotPassword(email) {
    const { data } = await apiClient.post("/auth/forgot-password", { email });
    return data;
  },

  async resetPassword(payload) {
    const { data } = await apiClient.post("/auth/reset-password", payload);
    return data;
  },
};
