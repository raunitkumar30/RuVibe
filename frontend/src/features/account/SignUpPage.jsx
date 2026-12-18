import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { getApiErrorMessage } from "../../api/client";
import { useRegister } from "../../hooks/useAuth";
import { AUTH_INPUT_CLASS, AuthAlert, AuthLayout } from "./AuthLayout";
import { registerSchema } from "./authSchemas";

export function SignUpPage() {
  const navigate = useNavigate();
  const registerMutation = useRegister();
  const [serverError, setServerError] = useState("");

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: { role: "user" },
  });

  const onSubmit = async (values) => {
    setServerError("");
    try {
      await registerMutation.mutateAsync(values);
      navigate("/", { replace: true });
    } catch (err) {
      setServerError(getApiErrorMessage(err, "Registration failed"));
    }
  };

  return (
    <AuthLayout title="Create account" subtitle="Join RuVibe for full-length music and curation">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <div>
          <label htmlFor="reg-username" className="block text-sm font-medium text-[var(--text-primary)]">
            Username
          </label>
          <input
            id="reg-username"
            type="text"
            {...register("username")}
            className={AUTH_INPUT_CLASS}
            placeholder="Your name"
          />
          {errors.username && (
            <p className="mt-1 text-xs text-red-600">{errors.username.message}</p>
          )}
        </div>

        <div>
          <label htmlFor="reg-email" className="block text-sm font-medium text-[var(--text-primary)]">
            Email
          </label>
          <input
            id="reg-email"
            type="email"
            {...register("email")}
            className={AUTH_INPUT_CLASS}
            placeholder="you@example.com"
          />
          {errors.email && <p className="mt-1 text-xs text-red-600">{errors.email.message}</p>}
        </div>

        <div>
          <label htmlFor="reg-password" className="block text-sm font-medium text-[var(--text-primary)]">
            Password
          </label>
          <input
            id="reg-password"
            type="password"
            {...register("password")}
            className={AUTH_INPUT_CLASS}
            placeholder="At least 6 characters"
          />
          {errors.password && (
            <p className="mt-1 text-xs text-red-600">{errors.password.message}</p>
          )}
        </div>

        <div>
          <label htmlFor="reg-role" className="block text-sm font-medium text-[var(--text-primary)]">
            Account type
          </label>
          <select id="reg-role" {...register("role")} className={AUTH_INPUT_CLASS}>
            <option value="user">Listener</option>
            <option value="artist">Artist</option>
          </select>
        </div>

        <AuthAlert variant="error" message={serverError} />

        <button
          type="submit"
          disabled={registerMutation.isPending}
          className="w-full rounded-lg bg-[var(--accent-primary)] px-4 py-2.5 text-sm font-semibold text-[var(--accent-on-primary)] hover:bg-[var(--accent-primary-hover)] disabled:opacity-60"
        >
          {registerMutation.isPending ? "Creating account..." : "Create account"}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-[var(--text-secondary)]">
        Already have an account?{" "}
        <Link
          to="/login"
          className="font-semibold text-[var(--text-primary)] underline hover:text-[var(--text-secondary)]"
        >
          Sign in
        </Link>
      </p>
    </AuthLayout>
  );
}

export const RegisterPage = SignUpPage;
