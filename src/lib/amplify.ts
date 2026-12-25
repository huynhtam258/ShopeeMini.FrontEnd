import { Amplify } from "aws-amplify";
import { cognitoUserPoolsTokenProvider } from "aws-amplify/auth/cognito";
import { CookieStorage } from "aws-amplify/utils";

const userPoolId = process.env.NEXT_PUBLIC_COGNITO_USER_POOL_ID ?? "";
const userPoolClientId = process.env.NEXT_PUBLIC_COGNITO_CLIENT_ID ?? "";

export const isCognitoConfigured = userPoolId !== "" && userPoolClientId !== "";

let configured = false;

/**
 * Cấu hình Amplify Auth một lần, chỉ chạy trên trình duyệt (trang được prerender trên server
 * nhưng mọi lời gọi Cognito đều nằm trong event handler / effect).
 * Import file này ở mọi module gọi API của Amplify để chắc chắn đã configure trước.
 */
export function configureAmplify() {
  if (configured || typeof window === "undefined") return;

  if (!isCognitoConfigured) {
    console.error(
      "[ShopeeMini] Thiếu NEXT_PUBLIC_COGNITO_USER_POOL_ID hoặc NEXT_PUBLIC_COGNITO_CLIENT_ID trong .env.local, không đăng nhập được."
    );
    return;
  }

  Amplify.configure({
    Auth: {
      Cognito: {
        userPoolId,
        userPoolClientId,
        loginWith: { email: true },
        signUpVerificationMethod: "code",
      },
    },
  });

  // Mặc định Amplify lưu token trong localStorage (script nào trên trang cũng đọc được).
  // Dùng cookie SameSite=Strict, chỉ gửi qua HTTPS khi trang chạy HTTPS (localhost là HTTP).
  cognitoUserPoolsTokenProvider.setKeyValueStorage(
    new CookieStorage({
      path: "/",
      expires: 7,
      sameSite: "strict",
      secure: window.location.protocol === "https:",
    })
  );

  configured = true;
}

configureAmplify();
