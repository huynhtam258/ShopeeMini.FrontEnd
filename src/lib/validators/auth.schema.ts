import { z } from "zod";

// Khớp password policy của Cognito User Pool (ci/setup-cognito.ps1): tối thiểu 8 ký tự.
const PASSWORD_MESSAGE = "Mật khẩu phải có từ 8 đến 100 ký tự";
const passwordField = z.string().min(8, PASSWORD_MESSAGE).max(100, PASSWORD_MESSAGE);

const emailField = z.string().min(1, "Vui lòng nhập email").email("Email không hợp lệ").max(256);

// Số Việt Nam: 0xxxxxxxxx, 84xxxxxxxxx hoặc +84xxxxxxxxx (9 số sau đầu số). Được đổi sang +84... trước khi gửi Cognito.
const VN_PHONE = /^(0|\+?84)\d{9}$/;

export const loginSchema = z.object({
  email: z.string().min(1, "Vui lòng nhập email").email("Email không hợp lệ"),
  password: z.string().min(1, "Vui lòng nhập mật khẩu"),
});
export type LoginFormValues = z.infer<typeof loginSchema>;

export const registerSchema = z.object({
  fullName: z.string().min(1, "Vui lòng nhập họ tên").max(200, "Họ tên tối đa 200 ký tự"),
  email: emailField,
  phone: z
    .string()
    .refine((value) => value === "" || VN_PHONE.test(value.replace(/[\s.-]/g, "")), {
      message: "Số điện thoại không hợp lệ (ví dụ 0912345678)",
    })
    .optional()
    .or(z.literal("")),
  password: passwordField,
  confirmPassword: z.string().min(1, "Vui lòng xác nhận mật khẩu"),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Mật khẩu xác nhận không khớp",
  path: ["confirmPassword"],
});
export type RegisterFormValues = z.infer<typeof registerSchema>;

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Vui lòng nhập mật khẩu hiện tại"),
  newPassword: passwordField,
  confirmNewPassword: z.string().min(1, "Vui lòng xác nhận mật khẩu mới"),
}).refine((data) => data.newPassword === data.confirmNewPassword, {
  message: "Mật khẩu xác nhận không khớp",
  path: ["confirmNewPassword"],
});
export type ChangePasswordFormValues = z.infer<typeof changePasswordSchema>;

const codeField = z.string().regex(/^\d{6}$/, "Mã xác minh gồm 6 chữ số");

export const confirmSignUpSchema = z.object({
  email: emailField,
  code: codeField,
});
export type ConfirmSignUpFormValues = z.infer<typeof confirmSignUpSchema>;

export const forgotPasswordSchema = z.object({
  email: emailField,
});
export type ForgotPasswordFormValues = z.infer<typeof forgotPasswordSchema>;

export const resetPasswordSchema = z.object({
  code: codeField,
  newPassword: passwordField,
  confirmNewPassword: z.string().min(1, "Vui lòng xác nhận mật khẩu mới"),
}).refine((data) => data.newPassword === data.confirmNewPassword, {
  message: "Mật khẩu xác nhận không khớp",
  path: ["confirmNewPassword"],
});
export type ResetPasswordFormValues = z.infer<typeof resetPasswordSchema>;

export const newPasswordSchema = z.object({
  newPassword: passwordField,
  confirmNewPassword: z.string().min(1, "Vui lòng xác nhận mật khẩu mới"),
}).refine((data) => data.newPassword === data.confirmNewPassword, {
  message: "Mật khẩu xác nhận không khớp",
  path: ["confirmNewPassword"],
});
export type NewPasswordFormValues = z.infer<typeof newPasswordSchema>;
