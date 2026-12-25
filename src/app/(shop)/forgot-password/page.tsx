"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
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
import { useConfirmForgotPassword, useForgotPassword } from "@/hooks/use-auth";
import {
  ForgotPasswordFormValues,
  forgotPasswordSchema,
  ResetPasswordFormValues,
  resetPasswordSchema,
} from "@/lib/validators/auth.schema";

// useSearchParams cần nằm trong Suspense để phần còn lại của trang vẫn prerender được.
export default function ForgotPasswordPage() {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center py-10">
      <Card className="w-full">
        <Suspense fallback={<CardContent className="py-10 text-center text-sm text-muted-foreground">Đang tải...</CardContent>}>
          <ForgotPasswordFlow />
        </Suspense>
      </Card>
    </div>
  );
}

function ForgotPasswordFlow() {
  const searchParams = useSearchParams();
  const [email, setEmail] = useState<string | null>(null);

  return email ? (
    <ResetPasswordStep email={email} onChangeEmail={() => setEmail(null)} />
  ) : (
    <RequestCodeStep initialEmail={searchParams.get("email") ?? ""} onCodeSent={setEmail} />
  );
}

function RequestCodeStep({ initialEmail, onCodeSent }: { initialEmail: string; onCodeSent: (email: string) => void }) {
  const forgotPassword = useForgotPassword();
  const form = useForm<ForgotPasswordFormValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: initialEmail },
  });

  function onSubmit(values: ForgotPasswordFormValues) {
    forgotPassword.mutate(values.email, { onSuccess: () => onCodeSent(values.email) });
  }

  return (
    <>
      <CardHeader>
        <CardTitle className="text-xl">Quên mật khẩu</CardTitle>
        <CardDescription>Nhập email đã đăng ký, chúng tôi sẽ gửi mã để đặt lại mật khẩu.</CardDescription>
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
            <Button type="submit" className="w-full" disabled={forgotPassword.isPending}>
              {forgotPassword.isPending && <Loader2 className="size-4 animate-spin" />}
              Gửi mã
            </Button>
          </form>
        </Form>

        <p className="mt-4 text-center text-sm text-muted-foreground">
          Nhớ mật khẩu rồi?{" "}
          <Link href="/login" className="font-medium text-primary hover:underline">
            Đăng nhập
          </Link>
        </p>
      </CardContent>
    </>
  );
}

function ResetPasswordStep({ email, onChangeEmail }: { email: string; onChangeEmail: () => void }) {
  const confirmForgotPassword = useConfirmForgotPassword();
  const form = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { code: "", newPassword: "", confirmNewPassword: "" },
  });

  function onSubmit(values: ResetPasswordFormValues) {
    confirmForgotPassword.mutate({ email, code: values.code, newPassword: values.newPassword });
  }

  return (
    <>
      <CardHeader>
        <CardTitle className="text-xl">Đặt lại mật khẩu</CardTitle>
        <CardDescription>
          Nhập mã 6 số đã gửi tới <span className="font-medium text-foreground">{email}</span> và mật khẩu mới.{" "}
          <button type="button" onClick={onChangeEmail} className="text-primary hover:underline">
            Đổi email
          </button>
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="code"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Mã xác minh</FormLabel>
                  <FormControl>
                    <Input inputMode="numeric" maxLength={6} placeholder="123456" autoComplete="one-time-code" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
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
            <Button type="submit" className="w-full" disabled={confirmForgotPassword.isPending}>
              {confirmForgotPassword.isPending && <Loader2 className="size-4 animate-spin" />}
              Đặt lại mật khẩu
            </Button>
          </form>
        </Form>
      </CardContent>
    </>
  );
}
