"use client";

import { useState } from "react";
import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { useCompleteNewPassword, useLogin } from "@/hooks/use-auth";
import {
  LoginFormValues,
  loginSchema,
  NewPasswordFormValues,
  newPasswordSchema,
} from "@/lib/validators/auth.schema";

export default function LoginPage() {
  const [needsNewPassword, setNeedsNewPassword] = useState(false);

  return (
    <div className="mx-auto flex max-w-md flex-col items-center py-10">
      <Card className="w-full">
        {needsNewPassword ? (
          <NewPasswordStep />
        ) : (
          <SignInStep onNewPasswordRequired={() => setNeedsNewPassword(true)} />
        )}
      </Card>
    </div>
  );
}

function SignInStep({ onNewPasswordRequired }: { onNewPasswordRequired: () => void }) {
  const login = useLogin();
  const form = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  function onSubmit(values: LoginFormValues) {
    login.mutate(values, {
      onSuccess: (next) => {
        if (next.kind === "new-password-required") onNewPasswordRequired();
      },
    });
  }

  return (
    <>
      <CardHeader>
        <CardTitle className="text-xl">Đăng nhập</CardTitle>
        <CardDescription>Đăng nhập để mua sắm và theo dõi đơn hàng của bạn.</CardDescription>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Email</FormLabel>
                  <FormControl>
                    <Input type="email" placeholder="you@example.com" autoComplete="email" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="password"
              render={({ field }) => (
                <FormItem>
                  <div className="flex items-center justify-between">
                    <FormLabel>Mật khẩu</FormLabel>
                    <Link href="/forgot-password" className="text-xs text-primary hover:underline">
                      Quên mật khẩu?
                    </Link>
                  </div>
                  <FormControl>
                    <Input type="password" placeholder="••••••••" autoComplete="current-password" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <Button type="submit" className="w-full" disabled={login.isPending}>
              {login.isPending && <Loader2 className="size-4 animate-spin" />}
              Đăng nhập
            </Button>
          </form>
        </Form>

        <p className="mt-4 text-center text-sm text-muted-foreground">
          Chưa có tài khoản?{" "}
          <Link href="/register" className="font-medium text-primary hover:underline">
            Đăng ký ngay
          </Link>
        </p>
      </CardContent>
    </>
  );
}

/** Tài khoản do admin tạo bằng mật khẩu tạm: Cognito bắt đặt mật khẩu mới ở lần đăng nhập đầu tiên. */
function NewPasswordStep() {
  const completeNewPassword = useCompleteNewPassword();
  const form = useForm<NewPasswordFormValues>({
    resolver: zodResolver(newPasswordSchema),
    defaultValues: { newPassword: "", confirmNewPassword: "" },
  });

  function onSubmit(values: NewPasswordFormValues) {
    completeNewPassword.mutate(values.newPassword);
  }

  return (
    <>
      <CardHeader>
        <CardTitle className="text-xl">Đặt mật khẩu mới</CardTitle>
        <CardDescription>
          Đây là lần đăng nhập đầu tiên của tài khoản này. Vui lòng đặt mật khẩu mới để tiếp tục.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="newPassword"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Mật khẩu mới</FormLabel>
                  <FormControl>
                    <Input type="password" placeholder="Tối thiểu 8 ký tự" autoComplete="new-password" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="confirmNewPassword"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Xác nhận mật khẩu mới</FormLabel>
                  <FormControl>
                    <Input type="password" autoComplete="new-password" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <Button type="submit" className="w-full" disabled={completeNewPassword.isPending}>
              {completeNewPassword.isPending && <Loader2 className="size-4 animate-spin" />}
              Lưu và đăng nhập
            </Button>
          </form>
        </Form>
      </CardContent>
    </>
  );
}
