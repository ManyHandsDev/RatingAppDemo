"use client";

/**
 * Login Form
 *
 * Email/password login form with inline validation, loading state,
 * and OAuth buttons. Uses server action for authentication.
 */

import { useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import { Loader2 } from "lucide-react";

import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Card, CardContent, CardHeader } from "@/shared/ui/card";
import { cn } from "@/shared/lib/utils";
import { signInWithEmail } from "@/features/auth/actions/auth-actions";
import { validateEmail, validatePassword } from "@/features/auth/lib/auth-helpers";
import { OAuthButtons } from "./oauth-buttons";

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [serverError, setServerError] = useState<string | null>(null);

  function validateField(field: "email" | "password") {
    setErrors((prev) => ({
      ...prev,
      [field]:
        field === "email"
          ? validateEmail(email) ?? undefined
          : validatePassword(password) ?? undefined,
    }));
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    // Validate all fields
    const emailError = validateEmail(email);
    const passwordError = validatePassword(password);

    if (emailError || passwordError) {
      setErrors({
        email: emailError ?? undefined,
        password: passwordError ?? undefined,
      });
      return;
    }

    setErrors({});
    setServerError(null);

    startTransition(async () => {
      const result = await signInWithEmail(email, password);

      if (result.success) {
        const redirectTo = searchParams.get("redirect") || "/";
        router.push(redirectTo);
        router.refresh();
      } else {
        setServerError(result.error);
      }
    });
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
    >
      <Card className="w-full max-w-[400px] mx-auto">
        <CardHeader className="items-center pb-2">
          {/* Animated Vibe logo */}
          <motion.h1
            className="text-4xl font-bold font-display bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent"
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.1 }}
          >
            Vibe
          </motion.h1>
          <p className="text-sm text-muted-foreground mt-1">
            Sign in to your account
          </p>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Email */}
            <div className="space-y-1.5">
              <label
                htmlFor="login-email"
                className="text-sm font-medium text-foreground"
              >
                Email
              </label>
              <Input
                id="login-email"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
                }}
                onBlur={() => validateField("email")}
                className={cn(errors.email && "border-destructive focus-visible:ring-destructive")}
                autoComplete="email"
                disabled={isPending}
              />
              {errors.email && (
                <p className="text-xs text-destructive">{errors.email}</p>
              )}
            </div>

            {/* Password */}
            <div className="space-y-1.5">
              <label
                htmlFor="login-password"
                className="text-sm font-medium text-foreground"
              >
                Password
              </label>
              <Input
                id="login-password"
                type="password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (errors.password) setErrors((prev) => ({ ...prev, password: undefined }));
                }}
                onBlur={() => validateField("password")}
                className={cn(errors.password && "border-destructive focus-visible:ring-destructive")}
                autoComplete="current-password"
                disabled={isPending}
              />
              {errors.password && (
                <p className="text-xs text-destructive">{errors.password}</p>
              )}
            </div>

            {/* Server error */}
            {serverError && (
              <motion.p
                className="text-sm text-destructive text-center rounded-md bg-destructive/10 py-2 px-3"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
              >
                {serverError}
              </motion.p>
            )}

            {/* Submit */}
            <motion.div whileTap={isPending ? undefined : { scale: 0.97 }}>
              <Button
                type="submit"
                className={cn(
                  "w-full h-11 font-medium relative overflow-hidden",
                  isPending && "pointer-events-none"
                )}
                disabled={isPending}
              >
                {isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                    Signing in...
                    {/* Shimmer overlay */}
                    <span className="absolute inset-0 -translate-x-full animate-[shimmer_1.5s_infinite] bg-gradient-to-r from-transparent via-white/10 to-transparent" />
                  </>
                ) : (
                  "Sign in"
                )}
              </Button>
            </motion.div>

            {/* Links */}
            <p className="text-sm text-center text-muted-foreground">
              Don&apos;t have an account?{" "}
              <Link
                href="/register"
                className="text-primary hover:underline font-medium"
              >
                Sign up
              </Link>
            </p>

            {/* OAuth */}
            <OAuthButtons />
          </form>
        </CardContent>
      </Card>
    </motion.div>
  );
}
