"use client";

/**
 * Register Form
 *
 * Registration form with display name, username (real-time validation),
 * email, and password (with strength indicator). Uses server action for
 * account creation.
 */

import { useState, useTransition, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import { Loader2, Check, X } from "lucide-react";

import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Card, CardContent, CardHeader } from "@/shared/ui/card";
import { cn } from "@/shared/lib/utils";
import { signUpWithEmail } from "@/features/auth/actions/auth-actions";
import {
  validateEmail,
  validatePassword,
  validateUsername,
} from "@/features/auth/lib/auth-helpers";
import { useDebounce } from "@/shared/hooks/use-debounce";
import { OAuthButtons } from "./oauth-buttons";

type PasswordStrength = "weak" | "fair" | "strong";

function getPasswordStrength(password: string): PasswordStrength {
  if (password.length < 6) return "weak";
  if (password.length < 8) return "fair";
  return "strong";
}

const strengthConfig: Record<PasswordStrength, { label: string; color: string; width: string }> = {
  weak: { label: "Weak", color: "bg-destructive", width: "w-1/3" },
  fair: { label: "Fair", color: "bg-[hsl(var(--star))]", width: "w-2/3" },
  strong: { label: "Strong", color: "bg-success", width: "w-full" },
};

export function RegisterForm() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [displayName, setDisplayName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [errors, setErrors] = useState<{
    displayName?: string;
    username?: string;
    email?: string;
    password?: string;
  }>({});
  const [serverError, setServerError] = useState<string | null>(null);

  // Real-time username validation
  const [usernameStatus, setUsernameStatus] = useState<"idle" | "valid" | "invalid">("idle");
  const debouncedUsername = useDebounce(username, 300);

  useEffect(() => {
    if (!debouncedUsername || debouncedUsername.length === 0) {
      setUsernameStatus("idle");
      return;
    }

    const error = validateUsername(debouncedUsername);
    if (error) {
      setUsernameStatus("invalid");
      setErrors((prev) => ({ ...prev, username: error }));
    } else {
      setUsernameStatus("valid");
      setErrors((prev) => ({ ...prev, username: undefined }));
    }
  }, [debouncedUsername]);

  function validateField(field: "displayName" | "email" | "password") {
    let error: string | null = null;

    if (field === "displayName") {
      error = !displayName.trim() ? "Display name is required" : null;
    } else if (field === "email") {
      error = validateEmail(email);
    } else if (field === "password") {
      error = validatePassword(password);
    }

    setErrors((prev) => ({
      ...prev,
      [field]: error ?? undefined,
    }));
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    // Validate all fields
    const displayNameError = !displayName.trim() ? "Display name is required" : null;
    const usernameError = validateUsername(username);
    const emailError = validateEmail(email);
    const passwordError = validatePassword(password);

    if (displayNameError || usernameError || emailError || passwordError) {
      setErrors({
        displayName: displayNameError ?? undefined,
        username: usernameError ?? undefined,
        email: emailError ?? undefined,
        password: passwordError ?? undefined,
      });
      return;
    }

    setErrors({});
    setServerError(null);

    startTransition(async () => {
      const result = await signUpWithEmail(
        email,
        password,
        username,
        displayName.trim()
      );

      if (result.success) {
        router.push("/");
        router.refresh();
      } else {
        setServerError(result.error);
      }
    });
  }

  const strength = getPasswordStrength(password);
  const showStrength = password.length > 0;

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
            Create your account
          </p>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Display Name */}
            <div className="space-y-1.5">
              <label
                htmlFor="register-displayname"
                className="text-sm font-medium text-foreground"
              >
                Display Name
              </label>
              <Input
                id="register-displayname"
                type="text"
                placeholder="Your name"
                value={displayName}
                onChange={(e) => {
                  setDisplayName(e.target.value);
                  if (errors.displayName) setErrors((prev) => ({ ...prev, displayName: undefined }));
                }}
                onBlur={() => validateField("displayName")}
                className={cn(
                  errors.displayName && "border-destructive focus-visible:ring-destructive"
                )}
                autoComplete="name"
                disabled={isPending}
              />
              {errors.displayName && (
                <p className="text-xs text-destructive">{errors.displayName}</p>
              )}
            </div>

            {/* Username */}
            <div className="space-y-1.5">
              <label
                htmlFor="register-username"
                className="text-sm font-medium text-foreground"
              >
                Username
              </label>
              <div className="relative">
                <Input
                  id="register-username"
                  type="text"
                  placeholder="cool_username"
                  value={username}
                  onChange={(e) => {
                    const val = e.target.value.replace(/\s/g, "");
                    setUsername(val);
                    setUsernameStatus("idle");
                  }}
                  className={cn(
                    "pr-9",
                    usernameStatus === "invalid" &&
                      "border-destructive focus-visible:ring-destructive",
                    usernameStatus === "valid" &&
                      "border-success focus-visible:ring-success"
                  )}
                  autoComplete="username"
                  disabled={isPending}
                />
                {/* Validation indicator */}
                {usernameStatus !== "idle" && (
                  <span className="absolute right-3 top-1/2 -translate-y-1/2">
                    {usernameStatus === "valid" ? (
                      <Check className="h-4 w-4 text-success" />
                    ) : (
                      <X className="h-4 w-4 text-destructive" />
                    )}
                  </span>
                )}
              </div>
              {errors.username && (
                <p className="text-xs text-destructive">{errors.username}</p>
              )}
              {usernameStatus === "idle" && username.length === 0 && (
                <p className="text-xs text-muted-foreground">
                  3-20 characters, letters, numbers, underscores
                </p>
              )}
            </div>

            {/* Email */}
            <div className="space-y-1.5">
              <label
                htmlFor="register-email"
                className="text-sm font-medium text-foreground"
              >
                Email
              </label>
              <Input
                id="register-email"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
                }}
                onBlur={() => validateField("email")}
                className={cn(
                  errors.email && "border-destructive focus-visible:ring-destructive"
                )}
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
                htmlFor="register-password"
                className="text-sm font-medium text-foreground"
              >
                Password
              </label>
              <Input
                id="register-password"
                type="password"
                placeholder="At least 6 characters"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (errors.password) setErrors((prev) => ({ ...prev, password: undefined }));
                }}
                onBlur={() => validateField("password")}
                className={cn(
                  errors.password && "border-destructive focus-visible:ring-destructive"
                )}
                autoComplete="new-password"
                disabled={isPending}
              />
              {/* Strength indicator */}
              {showStrength && (
                <div className="space-y-1">
                  <div className="h-1.5 w-full rounded-full bg-secondary overflow-hidden">
                    <motion.div
                      className={cn(
                        "h-full rounded-full",
                        strengthConfig[strength].color
                      )}
                      initial={{ width: 0 }}
                      animate={{ width: strength === "weak" ? "33%" : strength === "fair" ? "66%" : "100%" }}
                      transition={{ duration: 0.3 }}
                    />
                  </div>
                  <p
                    className={cn(
                      "text-xs",
                      strength === "weak" && "text-destructive",
                      strength === "fair" && "text-[hsl(var(--star))]",
                      strength === "strong" && "text-success"
                    )}
                  >
                    {strengthConfig[strength].label}
                  </p>
                </div>
              )}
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
                    Creating account...
                    <span className="absolute inset-0 -translate-x-full animate-[shimmer_1.5s_infinite] bg-gradient-to-r from-transparent via-white/10 to-transparent" />
                  </>
                ) : (
                  "Create account"
                )}
              </Button>
            </motion.div>

            {/* Links */}
            <p className="text-sm text-center text-muted-foreground">
              Already have an account?{" "}
              <Link
                href="/login"
                className="text-primary hover:underline font-medium"
              >
                Sign in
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
