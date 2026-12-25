import { apiClient } from "./client";
import { ApiResponse, CognitoSyncRequestDto, UserProfileDto } from "@/types";

// Đăng ký, đăng nhập, refresh, đăng xuất, đổi mật khẩu đều gọi thẳng Cognito (xem lib/cognito-auth.ts).
// Backend chỉ còn đồng bộ user và trả hồ sơ.
export const authService = {
  /** Tạo/liên kết user trong DB từ ID token Cognito, trả hồ sơ có id và role. */
  async syncCognitoUser(payload: CognitoSyncRequestDto) {
    const res = await apiClient.post<ApiResponse<UserProfileDto>>("/auth/cognito/sync", payload);
    return res.data.data;
  },

  async getProfile() {
    const res = await apiClient.get<ApiResponse<UserProfileDto>>("/users/me");
    return res.data.data;
  },
};
