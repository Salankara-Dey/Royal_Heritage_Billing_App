"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import { Eye, EyeOff, Loader2, Shield } from "lucide-react";
import Image from "next/image";

// ─── Validation ───────────────────────────────────────────────────────────────
const loginSchema = z.object({
  username: z.string().trim().min(1, "Username is required"),
  password: z.string().min(1, "Password is required"),
  totpCode: z.string().optional(),
});
type LoginForm = z.infer<typeof loginSchema>;

// ─── Page ─────────────────────────────────────────────────────────────────────
export default function LoginPage() {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [requireTotp, setRequireTotp]   = useState(false);
  const [loading, setLoading]           = useState(false);

  const { register, handleSubmit, formState: { errors } } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (data: LoginForm) => {
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify(data),
      });
      const json = await res.json();

      if (json.requireTotp) {
        setRequireTotp(true);
        toast.info("Enter your authenticator code to continue.");
        setLoading(false);
        return;
      }
      if (!res.ok) {
        toast.error(json.message ?? "Login failed");
        setLoading(false);
        return;
      }
      router.replace("/dashboard");
    } catch {
      toast.error("Network error. Please try again.");
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-navy-800 flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        {/* Logo */}
        <div className="flex flex-col items-center mb-8">
          <Image
            src="/logos/logo-dark.jpg"
            alt="The Royal Heritage"
            width={96}
            height={96}
            className="rounded-2xl border border-gold-500/40 shadow-lg object-cover"
            priority
          />
          <h1 className="font-serif text-2xl text-gold-300 mt-4 tracking-wide">
            The Royal Heritage
          </h1>
          <p className="text-gold-500 text-xs tracking-widest uppercase mt-1">
            Hotel Management System
          </p>
        </div>

        {/* Card */}
        <div className="bg-white rounded-2xl shadow-2xl p-8">
          <h2 className="text-navy-700 font-semibold text-lg mb-6">Staff Sign In</h2>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            {/* Username */}
            <div>
              <label className="block text-sm font-medium text-navy-700 mb-1">
                Username or Email
              </label>
              <input
                {...register("username")}
                type="text"
                autoComplete="username"
                className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-navy-500"
                placeholder="admin"
              />
              {errors.username && (
                <p className="text-red-500 text-xs mt-1">{errors.username.message}</p>
              )}
            </div>

            {/* Password */}
            <div>
              <label className="block text-sm font-medium text-navy-700 mb-1">
                Password
              </label>
              <div className="relative">
                <input
                  {...register("password")}
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  className="w-full border rounded-lg px-3 py-2 pr-10 text-sm focus:outline-none focus:ring-2 focus:ring-navy-500"
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
                  onClick={() => setShowPassword((v) => !v)}
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
              {errors.password && (
                <p className="text-red-500 text-xs mt-1">{errors.password.message}</p>
              )}
            </div>

            {/* TOTP (shown only when required) */}
            {requireTotp && (
              <div>
                <label className="block text-sm font-medium text-navy-700 mb-1 flex items-center gap-1">
                  <Shield size={13} /> Authenticator Code
                </label>
                <input
                  {...register("totpCode")}
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  className="w-full border rounded-lg px-3 py-2 text-sm font-mono tracking-widest focus:outline-none focus:ring-2 focus:ring-navy-500"
                  placeholder="000000"
                />
              </div>
            )}

            {/* Submit */}
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-navy-700 hover:bg-navy-800 text-white rounded-lg py-2.5 font-medium text-sm transition-colors disabled:opacity-60 flex items-center justify-center gap-2"
            >
              {loading && <Loader2 size={15} className="animate-spin" />}
              {loading ? "Signing in…" : "Sign In"}
            </button>
          </form>

          <div className="mt-4 text-center">
            <Link href="/forgot-password" className="text-xs text-navy-500 hover:underline">
              Forgot password?
            </Link>
          </div>
        </div>

        <p className="text-center text-gold-700 text-xs mt-6 opacity-60">
          © {new Date().getFullYear()} The Royal Heritage · Bhubaneswar
        </p>
      </div>
    </main>
  );
}
