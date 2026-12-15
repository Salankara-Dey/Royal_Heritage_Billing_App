"use client";

import { useState, useEffect, useCallback } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import { apiFetchJson } from "@/lib/net/api-fetch";
import {
  Eye,
  EyeOff,
  Loader2,
  ShieldCheck,
  User,
  Lock,
  ArrowRight,
  MapPin,
} from "lucide-react";
import Image from "next/image";

const loginSchema = z.object({
  username: z.string().trim().min(1, "Username is required"),
  password: z.string().min(1, "Password is required"),
  totpCode: z.string().optional(),
});
type LoginForm = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [requireTotp, setRequireTotp]   = useState(false);
  const [loading, setLoading]           = useState(false);
  const [dbReady, setDbReady]           = useState<"checking" | "ready" | "schema_error" | "no_users" | "reconnecting">("checking");

  // Warm up database connection on mount so serverless DB wake-up finishes before login submit
  const checkServerHealth = useCallback(async () => {
    setDbReady("checking");
    try {
      const { res, data } = await apiFetchJson<any>("/api/health", { cache: "no-store" }, { retries: 2, timeoutMs: 8000, redirectOnUnauthorized: false });
      if (!res.ok) {
        setDbReady("reconnecting");
        return;
      }
      if (data?.database?.schemaReady === false) {
        setDbReady("schema_error");
        return;
      }
      if (data?.database?.hasUsers === false) {
        setDbReady("no_users");
        return;
      }
      setDbReady("ready");
    } catch {
      setDbReady("reconnecting");
    }
  }, []);

  useEffect(() => {
    checkServerHealth();
  }, [checkServerHealth]);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (data: LoginForm) => {
    setLoading(true);
    try {
      const { res, data: json } = await apiFetchJson<any>(
        "/api/auth/login",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        },
        { retries: 2, timeoutMs: 12_000, redirectOnUnauthorized: false }
      );

      if (json?.requireTotp) {
        setRequireTotp(true);
        toast.info("Enter your 6-digit authenticator code to continue.");
        setLoading(false);
        return;
      }
      if (!res.ok) {
        toast.error(json?.message ?? "Login failed");
        setLoading(false);
        return;
      }
      toast.success("Welcome back to The Royal Heritage");
      router.replace("/dashboard");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Network error. Please try again.");
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-cream">
      {/* ── LEFT HERITAGE SHOWCASE PANEL ── */}
      <section className="hidden lg:flex lg:col-span-7 relative bg-navy-900 text-white flex-col justify-between p-12 border-r border-navy-800">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-6 border border-gold-500/20 rounded-xl"
        />

        {/* Top bar */}
        <div className="relative z-10 flex items-center justify-between text-xs text-gold-200">
          <span className="font-medium">Property Management &amp; GST Suite</span>
          <span className="font-mono text-gold-300 tabular-nums">
            GSTIN 21GREPP9662L1Z6
          </span>
        </div>

        {/* Centerpiece Crest */}
        <div className="relative z-10 max-w-lg mx-auto text-center space-y-6 py-6">
          <div className="inline-block">
            <Image
              src="/logos/logo-dark.jpg"
              alt="The Royal Heritage"
              width={116}
              height={116}
              className="rounded-xl border border-gold-500/50 shadow-xl object-cover"
              priority
            />
          </div>

          <div className="space-y-2">
            <h1 className="font-serif text-4xl font-bold tracking-tight text-gold-100">
              The Royal Heritage
            </h1>
            <p className="text-gold-400 text-xs font-medium">
              Luxury Stays, Royal Experiences
            </p>
          </div>

          <p className="text-sm text-navy-100 leading-relaxed max-w-md mx-auto">
            Front-desk operations, 3-floor room matrix, live guest folios, and editable GST tax
            invoicing for The Royal Heritage, Bhubaneswar.
          </p>

          {/* Architectural property specification row */}
          <dl className="grid grid-cols-3 gap-6 pt-6 border-t border-white/15 text-left">
            <div>
              <dt className="text-xs text-gold-300 font-medium">Inventory</dt>
              <dd className="text-sm font-semibold text-white mt-0.5 tabular-nums">15 Rooms (3 Floors)</dd>
            </div>
            <div>
              <dt className="text-xs text-gold-300 font-medium">Tax Compliance</dt>
              <dd className="text-sm font-semibold text-white mt-0.5">CGST, SGST &amp; IGST</dd>
            </div>
            <div>
              <dt className="text-xs text-gold-300 font-medium">Protection</dt>
              <dd className="text-sm font-semibold text-white mt-0.5">AES-256-GCM &amp; 2FA</dd>
            </div>
          </dl>
        </div>

        {/* Bottom Location & Compliance */}
        <div className="relative z-10 flex items-center justify-between text-xs text-navy-200 border-t border-white/10 pt-5">
          <span className="flex items-center gap-1.5">
            <MapPin size={13} className="text-gold-400 shrink-0" />
            KIIT Road, Patia, Bhubaneswar 751024, Odisha
          </span>
          <span className="text-gold-300">DPDP Act 2023 Compliant</span>
        </div>
      </section>

      {/* ── RIGHT SIGN-IN PANEL ── */}
      <section className="lg:col-span-5 flex flex-col justify-center items-center p-6 sm:p-10">
        <div className="w-full max-w-md space-y-6">
          {/* Mobile Brand Header */}
          <div className="flex flex-col items-center text-center lg:hidden">
            <Image
              src="/logos/logo-dark.jpg"
              alt="The Royal Heritage"
              width={72}
              height={72}
              className="rounded-xl border border-gold-500/60 shadow-md object-cover"
              priority
            />
            <h1 className="font-serif text-2xl font-bold text-navy-800 mt-3">
              The Royal Heritage
            </h1>
            <p className="text-gold-700 text-xs font-medium">
              Luxury Stays, Royal Experiences
            </p>
          </div>

          {/* Auth Card */}
          <div className="bg-white rounded-xl shadow-lg border border-slate-200 overflow-hidden">
            <div className="h-1 bg-navy-700" />

            <div className="p-7 sm:p-8 space-y-5">
              <div className="space-y-1">
                <h2 className="font-serif text-2xl font-bold text-slate-900">
                  Staff Sign In
                </h2>
                <p className="text-xs text-slate-500">
                  Manage rooms, reservations, guest folios, and GST invoices.
                </p>
              </div>

              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
                {/* Username */}
                <div>
                  <label className="form-label">Username or Email</label>
                  <div className="relative">
                    <User
                      size={15}
                      className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                    <input
                      {...register("username")}
                      type="text"
                      autoComplete="username"
                      className="w-full min-h-[40px] border border-slate-200 bg-slate-50/70 focus:bg-white rounded-lg pl-10 pr-4 py-2 text-sm text-slate-900 placeholder:text-slate-400 transition-colors"
                      placeholder="admin"
                    />
                  </div>
                  {errors.username && (
                    <p className="text-rose-600 text-xs mt-1">{errors.username.message}</p>
                  )}
                </div>

                {/* Password */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="form-label mb-0">Password</label>
                    <Link
                      href="/forgot-password"
                      className="text-xs font-medium text-navy-700 hover:underline transition-colors"
                    >
                      Forgot password?
                    </Link>
                  </div>
                  <div className="relative">
                    <Lock
                      size={15}
                      className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                    <input
                      {...register("password")}
                      type={showPassword ? "text" : "password"}
                      autoComplete="current-password"
                      className="w-full min-h-[40px] border border-slate-200 bg-slate-50/70 focus:bg-white rounded-lg pl-10 pr-11 py-2 text-sm text-slate-900 placeholder:text-slate-400 transition-colors"
                      placeholder="••••••••"
                    />
                    <button
                      type="button"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-navy-700 p-1.5 rounded-md transition-colors"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                    >
                      {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  </div>
                  {errors.password && (
                    <p className="text-rose-600 text-xs mt-1">{errors.password.message}</p>
                  )}
                </div>

                {/* TOTP (shown when 2FA is enabled on account) */}
                {requireTotp && (
                  <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 space-y-2 animate-fade-in">
                    <label className="text-xs font-semibold text-slate-800 flex items-center gap-1.5">
                      <ShieldCheck size={14} className="text-gold-600" />
                      Two-Factor Authenticator Code
                    </label>
                    <input
                      {...register("totpCode")}
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      className="w-full border border-slate-300 bg-white rounded-lg px-3 py-2 text-center text-base font-mono tracking-[0.4em]"
                      placeholder="000000"
                    />
                  </div>
                )}

                {/* Submit Button */}
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full min-h-[40px] bg-navy-700 hover:bg-navy-800 active:translate-y-px text-white rounded-lg py-2.5 font-semibold text-sm shadow-sm transition-[background-color,transform] duration-150 disabled:opacity-55 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {loading ? (
                    <>
                      <Loader2 size={15} className="animate-spin text-gold-400" />
                      Signing in…
                    </>
                  ) : (
                    <>
                      Sign In
                      <ArrowRight size={15} className="text-gold-400" />
                    </>
                  )}
                </button>
              </form>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                <span className="flex items-center gap-1.5">
                  {dbReady === "ready" ? (
                    <>
                      <ShieldCheck size={13} className="text-emerald-600" />
                      Database connected
                    </>
                  ) : dbReady === "checking" ? (
                    <>
                      <Loader2 size={12} className="animate-spin text-amber-600" />
                      Connecting to database…
                    </>
                  ) : dbReady === "schema_error" ? (
                    <span className="text-rose-600 font-medium">
                      Schema sync needed (run db:push)
                    </span>
                  ) : dbReady === "no_users" ? (
                    <span className="text-amber-700 font-medium">
                      No staff users seeded (run db:seed)
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={checkServerHealth}
                      className="text-amber-700 hover:underline font-medium"
                    >
                      Server reconnecting (Retry)
                    </button>
                  )}
                </span>
                <span className="tabular-nums">8h session</span>
              </div>
            </div>
          </div>

          <p className="text-center text-xs text-slate-500">
            © {new Date().getFullYear()} The Royal Heritage, Patia, Bhubaneswar (+91 78540 23335)
          </p>
        </div>
      </section>
    </main>
  );
}
