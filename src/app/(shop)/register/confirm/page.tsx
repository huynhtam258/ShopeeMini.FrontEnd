"use client";

import { Suspense } from "react";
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
import { useConfirmSignUp, useResendSignUpCode } from "@/hooks/use-auth";
import { ConfirmSignUpFormValues, confirmSignUpSchema } from "@/lib/validators/auth.schema";

// useSearchParams cần nằm trong Suspense để phần còn lại của trang vẫn prerender được.
export default function ConfirmSignUpPage() {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center py-10">
      <Card className="w-full">
        <Suspense fallback={<CardContent className="py-10 text-center text-sm text-muted-foreground">Đang tải...</CardContent>}>
          <ConfirmSignUpForm />
        </Suspense>
      </Card>
    </div>
  );
}

function ConfirmSignUpForm() {
  const searchParams = useSearchParams();
  const confirm = useConfirmSignUp();
  const resend = useResendSignUpCode();

  const form = useForm<ConfirmSignUpFormValues>({
    resolver: zodResolver(confirmSignUpSchema),
    defaultValues: { email: searchParams.get("email") ?? "", code: "" },
  });

  function onSubmit(values: ConfirmSignUpFormValues) {
    confirm.mutate(values);
  }

  async function onResend() {
    const valid = await form.trigger("email");
    if (valid) resend.mutate(form.getValues("email"));
  }

  return (
    <>
      <CardHeader>
        <CardTitle className="text-xl">Xác minh email</CardTitle>
        <CardDescription>
          Nhập mã 6 số vừa được gửi tới email của bạn. Không thấy email thì kiểm tra thư mục Spam.
        </CardDescription>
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
                    <Input type="email" autoComplete="email" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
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
            <Button type="submit" className="w-full" disabled={confirm.isPending}>
              {confirm.isPending && <Loader2 className="size-4 animate-spin" />}
              Xác minh
            </Button>
            <Button type="button" variant="outline" className="w-full" onClick={onResend} disabled={resend.isPending}>
              {resend.isPending && <Loader2 className="size-4 animate-spin" />}
              Gửi lại mã
            </Button>
          </form>
        </Form>

        <p className="mt-4 text-center text-sm text-muted-foreground">
          Đã xác minh rồi?{" "}
          <Link href="/login" className="font-medium text-primary hover:underline">
            Đăng nhập
          </Link>
        </p>
      </CardContent>
    </>
  );
}
