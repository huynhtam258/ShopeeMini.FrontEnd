import "@/lib/amplify";
import {
  autoSignIn,
  confirmResetPassword,
  confirmSignIn,
  confirmSignUp,
  fetchAuthSession,
  resendSignUpCode,
  resetPassword,
  signIn,
  signOut,
  signUp,
  updatePassword,
} from "aws-amplify/auth";
import { isCognitoConfigured } from "@/lib/amplify";

/** Bước tiếp theo sau khi gọi signIn / confirmSignIn, đã rút gọn cho các màn hình của ShopeeMini. */
export type SignInNextStep =
  | { kind: "done" }
  | { kind: "confirm-sign-up" }
  | { kind: "new-password-required" }
  | { kind: "reset-password" }
  | { kind: "unsupported"; step: string };

function assertConfigured() {
  if (!isCognitoConfigured) {
    throw new Error("Hệ thống chưa cấu hình Cognito (thiếu biến môi trường NEXT_PUBLIC_COGNITO_*).");
  }
}

function toNextStep(signInStep: string): SignInNextStep {
  switch (signInStep) {
    case "DONE":
      return { kind: "done" };
    case "CONFIRM_SIGN_UP":
      return { kind: "confirm-sign-up" };
    case "CONFIRM_SIGN_IN_WITH_NEW_PASSWORD_REQUIRED":
      return { kind: "new-password-required" };
    case "RESET_PASSWORD":
      return { kind: "reset-password" };
    default:
      return { kind: "unsupported", step: signInStep };
  }
}

/**
 * Chuyển số điện thoại Việt Nam sang định dạng E.164 mà Cognito yêu cầu:
 * "0912345678" → "+84912345678". Giá trị đã có "+" thì giữ nguyên.
 */
export function toE164Phone(phone?: string | null): string | undefined {
  const value = phone?.replace(/[\s.-]/g, "");
  if (!value) return undefined;
  if (value.startsWith("+")) return value;
  if (value.startsWith("84")) return `+${value}`;
  if (value.startsWith("0")) return `+84${value.slice(1)}`;
  return `+84${value}`;
}

export const cognitoAuth = {
  async signIn(email: string, password: string): Promise<SignInNextStep> {
    assertConfigured();
    try {
      const { nextStep } = await signIn({ username: email, password });
      return toNextStep(nextStep.signInStep);
    } catch (error) {
      // Còn phiên Cognito cũ (ví dụ đăng nhập tài khoản khác chưa đăng xuất): đăng xuất rồi thử lại một lần.
      if (error instanceof Error && error.name === "UserAlreadyAuthenticatedException") {
        await signOut();
        const { nextStep } = await signIn({ username: email, password });
        return toNextStep(nextStep.signInStep);
      }
      throw error;
    }
  },

  /** Đặt mật khẩu mới cho tài khoản do admin tạo (lần đăng nhập đầu tiên). */
  async completeNewPassword(newPassword: string): Promise<SignInNextStep> {
    const { nextStep } = await confirmSignIn({ challengeResponse: newPassword });
    return toNextStep(nextStep.signInStep);
  },

  async signUp(input: { email: string; password: string; fullName: string; phone?: string | null }) {
    assertConfigured();
    const phoneNumber = toE164Phone(input.phone);
    const { nextStep } = await signUp({
      username: input.email,
      password: input.password,
      options: {
        userAttributes: {
          email: input.email,
          name: input.fullName,
          ...(phoneNumber ? { phone_number: phoneNumber } : {}),
        },
        // Sau khi xác minh email xong thì tự đăng nhập, khỏi bắt người dùng nhập lại mật khẩu.
        autoSignIn: true,
      },
    });
    return nextStep.signUpStep;
  },

  /** Xác minh email bằng mã 6 số. Trả về true nếu đã tự đăng nhập xong. */
  async confirmSignUp(email: string, code: string): Promise<boolean> {
    const { nextStep } = await confirmSignUp({ username: email, confirmationCode: code });
    if (nextStep.signUpStep !== "COMPLETE_AUTO_SIGN_IN") return false;

    // autoSignIn chỉ chạy được trong cùng phiên trình duyệt với lúc signUp (tải lại trang là mất).
    try {
      const result = await autoSignIn();
      return result.nextStep.signInStep === "DONE";
    } catch {
      return false;
    }
  },

  async resendSignUpCode(email: string) {
    await resendSignUpCode({ username: email });
  },

  async forgotPassword(email: string) {
    assertConfigured();
    await resetPassword({ username: email });
  },

  async confirmForgotPassword(email: string, code: string, newPassword: string) {
    await confirmResetPassword({ username: email, confirmationCode: code, newPassword });
  },

  async changePassword(oldPassword: string, newPassword: string) {
    await updatePassword({ oldPassword, newPassword });
  },

  /** global: true thu hồi refresh token trên mọi thiết bị. Lỗi mạng thì vẫn xóa phiên ở trình duyệt. */
  async signOut() {
    if (!isCognitoConfigured) return;
    try {
      await signOut({ global: true });
    } catch {
      await signOut().catch(() => undefined);
    }
  },

  /** Access token để gọi API backend. Amplify tự dùng refresh token khi access token sắp hết hạn. */
  async getAccessToken(forceRefresh = false): Promise<string | null> {
    if (!isCognitoConfigured) return null;
    try {
      const session = await fetchAuthSession({ forceRefresh });
      return session.tokens?.accessToken?.toString() ?? null;
    } catch {
      return null;
    }
  },

  /** ID token gửi cho POST /api/auth/cognito/sync (chứa email, họ tên, group). */
  async getIdToken(): Promise<string | null> {
    if (!isCognitoConfigured) return null;
    const session = await fetchAuthSession();
    return session.tokens?.idToken?.toString() ?? null;
  },
};

const COGNITO_ERROR_MESSAGES: Record<string, string> = {
  UserNotFoundException: "Email hoặc mật khẩu không đúng.",
  NotAuthorizedException: "Email hoặc mật khẩu không đúng.",
  UsernameExistsException: "Email đã được sử dụng.",
  UserNotConfirmedException: "Tài khoản chưa xác minh email.",
  PasswordResetRequiredException: "Bạn cần đặt lại mật khẩu trước khi đăng nhập.",
  CodeMismatchException: "Mã xác minh không đúng.",
  ExpiredCodeException: "Mã xác minh đã hết hạn, vui lòng gửi lại mã mới.",
  InvalidPasswordException: "Mật khẩu chưa đạt yêu cầu (tối thiểu 8 ký tự).",
  LimitExceededException: "Bạn thao tác quá nhiều lần, vui lòng thử lại sau ít phút.",
  TooManyRequestsException: "Bạn thao tác quá nhanh, vui lòng thử lại sau.",
  TooManyFailedAttemptsException: "Nhập sai quá nhiều lần, vui lòng thử lại sau.",
  CodeDeliveryFailureException: "Không gửi được mã xác minh, vui lòng thử lại.",
  NetworkError: "Không thể kết nối tới máy chủ xác thực. Vui lòng kiểm tra kết nối mạng.",
};

/** Chuyển lỗi của Amplify/Cognito sang thông báo tiếng Việt. Trả về null nếu không phải lỗi Cognito. */
export function getCognitoErrorMessage(error: unknown): string | null {
  if (!(error instanceof Error)) return null;

  if (error.name === "NotAuthorizedException" && /disabled/i.test(error.message)) {
    return "Tài khoản đã bị khóa.";
  }
  // Cognito tạm khóa đăng nhập sau nhiều lần sai: NotAuthorizedException "Password attempts exceeded".
  if (error.name === "NotAuthorizedException" && /attempts exceeded/i.test(error.message)) {
    return COGNITO_ERROR_MESSAGES.TooManyFailedAttemptsException;
  }
  if (error.name === "InvalidParameterException" && /phone/i.test(error.message)) {
    return "Số điện thoại không hợp lệ.";
  }

  return COGNITO_ERROR_MESSAGES[error.name] ?? null;
}
