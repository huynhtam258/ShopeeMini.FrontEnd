"use client";

import axios from "axios";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { authService } from "@/lib/api/auth.service";
import { getApiErrorMessage } from "@/lib/api/client";
import { cognitoAuth, getCognitoErrorMessage, SignInNextStep } from "@/lib/cognito-auth";
import { queryKeys } from "@/lib/query-keys";
import { useAuthStore } from "@/store/auth.store";
import { useCartStore } from "@/store/cart.store";
import {
  ChangePasswordRequestDto,
  LoginRequestDto,
  RegisterRequestDto,
  UserProfileDto,
} from "@/types";

/** Thông báo lỗi tiếng Việt: ưu tiên lỗi Cognito, sau đó tới message của backend. */
export function getAuthErrorMessage(error: unknown, fallback: string) {
  const cognitoMessage = getCognitoErrorMessage(error);
  if (cognitoMessage) return cognitoMessage;
  if (axios.isAxiosError(error)) return getApiErrorMessage(error, fallback);
  return error instanceof Error && error.message ? error.message : fallback;
}

export function confirmSignUpPath(email: string) {
  return `/register/confirm?email=${encodeURIComponent(email)}`;
}

/**
 * Sau khi Cognito báo đăng nhập xong: gửi ID token cho backend để tạo/liên kết user trong DB,
 * rồi lưu hồ sơ (id, role) vào store và chuyển trang theo vai trò.
 */
function useCompleteSignIn() {
  const setUser = useAuthStore((s) => s.setUser);
  const router = useRouter();
  const queryClient = useQueryClient();

  return async (welcome = true): Promise<UserProfileDto> => {
    const idToken = await cognitoAuth.getIdToken();
    if (!idToken) {
      throw new Error("Không lấy được phiên đăng nhập Cognito.");
    }

    let profile: UserProfileDto;
    try {
      profile = await authService.syncCognitoUser({ idToken });
    } catch (error) {
      // Backend từ chối (tài khoản bị khóa, email chưa xác minh...): không để lại phiên Cognito dở dang.
      await cognitoAuth.signOut();
      throw error;
    }

    setUser(profile);
    queryClient.invalidateQueries();
    if (welcome) toast.success(`Chào mừng, ${profile.fullName}!`);
    router.push(profile.role === "Admin" ? "/admin/products" : "/");
    return profile;
  };
}

export function useProfile() {
  const user = useAuthStore((s) => s.user);
  return useQuery({
    queryKey: queryKeys.profile,
    queryFn: authService.getProfile,
    enabled: !!user,
    staleTime: 5 * 60_000,
  });
}

/**
 * Đăng nhập. Kết quả là bước tiếp theo để trang login xử lý:
 * - "done": đã đồng bộ và chuyển trang.
 * - "new-password-required": tài khoản do admin tạo, phải đặt mật khẩu mới (useCompleteNewPassword).
 * - "confirm-sign-up" / "reset-password": hook tự chuyển sang trang tương ứng.
 */
export function useLogin() {
  const router = useRouter();
  const completeSignIn = useCompleteSignIn();

  return useMutation({
    mutationFn: async (payload: LoginRequestDto): Promise<SignInNextStep> => {
      const next = await cognitoAuth.signIn(payload.email, payload.password);
      if (next.kind === "done") await completeSignIn();
      return next;
    },
    onSuccess: (next, payload) => {
      if (next.kind === "confirm-sign-up") {
        toast.info("Tài khoản chưa xác minh email. Vui lòng nhập mã đã gửi tới email của bạn.");
        void cognitoAuth.resendSignUpCode(payload.email).catch(() => undefined);
        router.push(confirmSignUpPath(payload.email));
      } else if (next.kind === "reset-password") {
        toast.info("Bạn cần đặt lại mật khẩu trước khi đăng nhập.");
        router.push(`/forgot-password?email=${encodeURIComponent(payload.email)}`);
      } else if (next.kind === "unsupported") {
        toast.error(`Bước đăng nhập chưa được hỗ trợ: ${next.step}`);
      }
    },
    onError: (error) => {
      toast.error(getAuthErrorMessage(error, "Đăng nhập thất bại."));
    },
  });
}

export function useCompleteNewPassword() {
  const completeSignIn = useCompleteSignIn();

  return useMutation({
    mutationFn: async (newPassword: string) => {
      const next = await cognitoAuth.completeNewPassword(newPassword);
      if (next.kind !== "done") {
        throw new Error("Không hoàn tất được việc đặt mật khẩu mới, vui lòng đăng nhập lại.");
      }
      await completeSignIn();
    },
    onError: (error) => {
      toast.error(getAuthErrorMessage(error, "Đặt mật khẩu mới thất bại."));
    },
  });
}

export function useRegister() {
  const router = useRouter();

  return useMutation({
    mutationFn: (payload: RegisterRequestDto) => cognitoAuth.signUp(payload),
    onSuccess: (_step, payload) => {
      toast.success("Đăng ký thành công! Vui lòng kiểm tra email để lấy mã xác minh.");
      router.push(confirmSignUpPath(payload.email));
    },
    onError: (error) => {
      toast.error(getAuthErrorMessage(error, "Đăng ký thất bại."));
    },
  });
}

export function useConfirmSignUp() {
  const router = useRouter();
  const completeSignIn = useCompleteSignIn();

  return useMutation({
    mutationFn: async ({ email, code }: { email: string; code: string }) => {
      const signedIn = await cognitoAuth.confirmSignUp(email, code);
      if (signedIn) await completeSignIn();
      return signedIn;
    },
    onSuccess: (signedIn) => {
      if (!signedIn) {
        // Tải lại trang giữa chừng thì Amplify mất trạng thái autoSignIn: cho đăng nhập lại bằng tay.
        toast.success("Xác minh email thành công! Vui lòng đăng nhập.");
        router.push("/login");
      }
    },
    onError: (error) => {
      toast.error(getAuthErrorMessage(error, "Xác minh thất bại."));
    },
  });
}

export function useResendSignUpCode() {
  return useMutation({
    mutationFn: (email: string) => cognitoAuth.resendSignUpCode(email),
    onSuccess: () => toast.success("Đã gửi lại mã xác minh."),
    onError: (error) => toast.error(getAuthErrorMessage(error, "Không gửi lại được mã.")),
  });
}

export function useForgotPassword() {
  return useMutation({
    mutationFn: (email: string) => cognitoAuth.forgotPassword(email),
    onSuccess: () => toast.success("Nếu email tồn tại, mã đặt lại mật khẩu đã được gửi tới email đó."),
    onError: (error) => toast.error(getAuthErrorMessage(error, "Không gửi được mã đặt lại mật khẩu.")),
  });
}

export function useConfirmForgotPassword() {
  const router = useRouter();

  return useMutation({
    mutationFn: ({ email, code, newPassword }: { email: string; code: string; newPassword: string }) =>
      cognitoAuth.confirmForgotPassword(email, code, newPassword),
    onSuccess: () => {
      toast.success("Đặt lại mật khẩu thành công! Vui lòng đăng nhập.");
      router.push("/login");
    },
    onError: (error) => toast.error(getAuthErrorMessage(error, "Đặt lại mật khẩu thất bại.")),
  });
}

export function useLogout() {
  const clear = useAuthStore((s) => s.clear);
  const clearCart = useCartStore((s) => s.clear);
  const router = useRouter();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => cognitoAuth.signOut(),
    onSettled: () => {
      clear();
      clearCart();
      queryClient.clear();
      router.push("/login");
    },
  });
}

export function useChangePassword() {
  return useMutation({
    mutationFn: (payload: ChangePasswordRequestDto) =>
      cognitoAuth.changePassword(payload.currentPassword, payload.newPassword),
    onSuccess: () => {
      toast.success("Đổi mật khẩu thành công.");
    },
    onError: (error) => {
      const message =
        error instanceof Error && error.name === "NotAuthorizedException"
          ? "Mật khẩu hiện tại không đúng."
          : getAuthErrorMessage(error, "Đổi mật khẩu thất bại.");
      toast.error(message);
    },
  });
}
