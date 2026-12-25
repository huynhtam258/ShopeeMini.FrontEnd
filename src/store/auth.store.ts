import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { UserProfileDto, UserRole } from "@/types";

export interface AuthUser {
  id: number;
  email: string;
  fullName: string;
  role: UserRole;
}

/**
 * Chỉ giữ thông tin hiển thị của user. Token do Amplify quản lý (cookie), không lưu ở đây.
 * `user != null` nghĩa là đã đăng nhập Cognito và đã đồng bộ với backend (POST /auth/cognito/sync).
 */
interface AuthState {
  user: AuthUser | null;
  hasHydrated: boolean;
  setUser: (profile: UserProfileDto) => void;
  updateProfile: (partial: Partial<AuthUser>) => void;
  clear: () => void;
  setHasHydrated: (state: boolean) => void;
}

// Key cũ lưu cả accessToken/refreshToken của luồng JWT tự phát hành: xóa đi cho sạch.
const LEGACY_STORAGE_KEY = "shopeemini-auth";
if (typeof window !== "undefined") {
  window.localStorage.removeItem(LEGACY_STORAGE_KEY);
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      hasHydrated: false,
      setUser: (profile) =>
        set({
          user: {
            id: profile.id,
            email: profile.email,
            fullName: profile.fullName,
            role: profile.role,
          },
        }),
      updateProfile: (partial) =>
        set((state) => ({
          user: state.user ? { ...state.user, ...partial } : state.user,
        })),
      clear: () => set({ user: null }),
      setHasHydrated: (state) => set({ hasHydrated: state }),
    }),
    {
      name: "shopeemini-auth-v2",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ user: state.user }),
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
    }
  )
);

export function isAdmin(role: UserRole | undefined | null) {
  return role === "Admin";
}
