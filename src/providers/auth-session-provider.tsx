"use client";

import { useEffect } from "react";
import { cognitoAuth } from "@/lib/cognito-auth";
import { useAuthStore } from "@/store/auth.store";
import { useCartStore } from "@/store/cart.store";

/**
 * Store giữ `user` trong localStorage, còn phiên Cognito nằm trong cookie (hết hạn sau 7 ngày, hoặc bị
 * thu hồi khi đăng xuất ở thiết bị khác). Khi mở app, nếu store còn user mà không còn phiên Cognito
 * thì xóa user, để giao diện không hiện "đã đăng nhập" giả.
 */
export function AuthSessionProvider({ children }: { children: React.ReactNode }) {
  const hasHydrated = useAuthStore((s) => s.hasHydrated);

  useEffect(() => {
    if (!hasHydrated || !useAuthStore.getState().user) return;

    let cancelled = false;
    cognitoAuth.getAccessToken().then((token) => {
      if (!cancelled && !token) {
        useAuthStore.getState().clear();
        useCartStore.getState().clear();
      }
    });

    return () => {
      cancelled = true;
    };
  }, [hasHydrated]);

  return <>{children}</>;
}
