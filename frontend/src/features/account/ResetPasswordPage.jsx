import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { getApiErrorMessage } from "../../api/client";
import { authApi } from "../../api/auth.api";
import { AUTH_INPUT_CLASS, AuthAlert, AuthLayout } from "./AuthLayout";
import { resetSchema } from "./authSchemas";

export function ResetPasswordPage() {
  const navigate = useNavigate();
  const [errorMessage, setErrorMessage] = useState("");

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(resetSchema) });

  const onSubmit = async (values) => {
    setErrorMessage("");
    try {
      await authApi.resetPassword(values);
      navigate("/login", { replace: true });
    } catch (err) {
      setErrorMessage(getApiErrorMessage(err, "Unable to reset password"));
    }
  };

  return (
    <AuthLayout title="Set new password" subtitle="Enter your reset token and choose a new password">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <div>
          <label htmlFor="reset-token" className="block text-sm font-medium text-[var(--text-primary)]">
            Reset Token
          </label>
          <input id="reset-token" type="text" {...register("token")} className={AUTH_INPUT_CLASS} />
          {errors.token && <p className="mt-1 text-xs text-red-600">{errors.token.message}</p>}
        </div>
        <div>
          <label htmlFor="reset-password" className="block text-sm font-medium text-[var(--text-primary)]">
            New Password
          </label>
          <input
            id="reset-password"
            type="password"
            {...register("password")}
            className={AUTH_INPUT_CLASS}
          />
          {errors.password && (
            <p className="mt-1 text-xs text-red-600">{errors.password.message}</p>
          )}
        </div>
        <AuthAlert variant="error" message={errorMessage} />
        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full rounded-lg bg-[var(--accent-primary)] px-4 py-2.5 text-sm font-semibold text-[var(--accent-on-primary)] hover:bg-[var(--accent-primary-hover)] disabled:opacity-60"
        >
          {isSubmitting ? "Updating..." : "Update password"}
        </button>
      </form>
    </AuthLayout>
  );
}
