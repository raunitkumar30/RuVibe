import { useState } from "react";
import { Link } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { getApiErrorMessage } from "../../api/client";
import { authApi } from "../../api/auth.api";
import { AUTH_INPUT_CLASS, AuthAlert, AuthLayout } from "./AuthLayout";
import { forgotSchema } from "./authSchemas";

export function ForgotPasswordPage() {
  const [statusMessage, setStatusMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(forgotSchema) });

  const onSubmit = async ({ email }) => {
    setErrorMessage("");
    setStatusMessage("");
    try {
      const data = await authApi.forgotPassword(email);
      setStatusMessage(data.message || "Reset instructions generated.");
    } catch (err) {
      setErrorMessage(getApiErrorMessage(err, "Unable to process request"));
    }
  };

  return (
    <AuthLayout title="Reset password" subtitle="Enter your email to request a password reset">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <div>
          <label htmlFor="forgot-email" className="block text-sm font-medium text-[var(--text-primary)]">
            Email
          </label>
          <input
            id="forgot-email"
            type="email"
            {...register("email")}
            className={AUTH_INPUT_CLASS}
            placeholder="you@example.com"
          />
          {errors.email && <p className="mt-1 text-xs text-red-600">{errors.email.message}</p>}
        </div>
        <AuthAlert variant="success" message={statusMessage} />
        <AuthAlert variant="error" message={errorMessage} />
        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full rounded-lg bg-[var(--accent-primary)] px-4 py-2.5 text-sm font-semibold text-[var(--accent-on-primary)] hover:bg-[var(--accent-primary-hover)] disabled:opacity-60"
        >
          {isSubmitting ? "Sending..." : "Send reset link"}
        </button>
      </form>
      <p className="mt-6 text-center text-sm text-[var(--text-secondary)]">
        <Link
          to="/reset-password"
          className="font-medium text-[var(--text-primary)] underline hover:text-[var(--text-secondary)]"
        >
          Have a reset token?
        </Link>{" "}
        ·{" "}
        <Link
          to="/login"
          className="font-medium text-[var(--text-primary)] underline hover:text-[var(--text-secondary)]"
        >
          Back to sign in
        </Link>
      </p>
    </AuthLayout>
  );
}
