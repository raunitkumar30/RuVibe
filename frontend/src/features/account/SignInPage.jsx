import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { getApiErrorMessage } from "../../api/client";
import { useGoogleLogin, useLogin } from "../../hooks/useAuth";
import { AUTH_INPUT_CLASS, AuthAlert, AuthLayout } from "./AuthLayout";
import { GoogleAuthButton } from "./GoogleAuthButton";
import { loginSchema } from "./authSchemas";

export function SignInPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from || "/";
  const loginNotice = location.state?.message || "";
  const loginMutation = useLogin();
  const googleMutation = useGoogleLogin();
  const [serverError, setServerError] = useState("");

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({ resolver: zodResolver(loginSchema) });

  const onSubmit = async (values) => {
    setServerError("");
    try {
      await loginMutation.mutateAsync(values);
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setServerError(getApiErrorMessage(err, "Login failed"));
    }
  };

  return (
    <AuthLayout title="Welcome back" subtitle="Sign in to continue listening on RuVibe">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <AuthAlert variant="info" message={loginNotice} />
        <div>
          <label htmlFor="login-email" className="block text-sm font-medium text-[var(--text-primary)]">
            Email
          </label>
          <input
            id="login-email"
            type="email"
            autoComplete="email"
            {...register("email")}
            className={AUTH_INPUT_CLASS}
            placeholder="you@example.com"
          />
          {errors.email && <p className="mt-1 text-xs text-red-600">{errors.email.message}</p>}
        </div>

        <div>
          <div className="flex items-center justify-between">
            <label htmlFor="login-password" className="block text-sm font-medium text-[var(--text-primary)]">
              Password
            </label>
            <Link
              to="/forgot-password"
              className="text-xs font-medium text-[var(--text-primary)] underline hover:text-[var(--text-secondary)]"
            >
              Forgot password?
            </Link>
          </div>
          <input
            id="login-password"
            type="password"
            autoComplete="current-password"
            {...register("password")}
            className={AUTH_INPUT_CLASS}
            placeholder="••••••••"
          />
          {errors.password && (
            <p className="mt-1 text-xs text-red-600">{errors.password.message}</p>
          )}
        </div>

        <AuthAlert variant="error" message={serverError} />

        <button
          type="submit"
          disabled={loginMutation.isPending}
          className="w-full rounded-lg bg-[var(--accent-primary)] px-4 py-2.5 text-sm font-semibold text-[var(--accent-on-primary)] hover:bg-[var(--accent-primary-hover)] disabled:opacity-60"
        >
          {loginMutation.isPending ? "Signing in..." : "Sign in"}
        </button>
      </form>

      <GoogleAuthButton
        onCredential={(credential) => googleMutation.mutateAsync(credential)}
        onSuccess={() => navigate(redirectTo, { replace: true })}
        onError={setServerError}
      />

      <p className="mt-6 text-center text-sm text-[var(--text-secondary)]">
        New to RuVibe?{" "}
        <Link
          to="/register"
          className="font-semibold text-[var(--text-primary)] underline hover:text-[var(--text-secondary)]"
        >
          Create an account
        </Link>
      </p>
    </AuthLayout>
  );
}

export const LoginPage = SignInPage;
