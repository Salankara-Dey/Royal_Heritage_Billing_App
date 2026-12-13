"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import {
  Eye,
  EyeOff,
  Loader2,
  Shield,
  ShieldCheck,
  User,
  Lock,
  Sparkles,
  Building2,
  Receipt,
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
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const json = await res.json();

      if (json.requireTotp) {
        setRequireTotp(true);
        toast.info("Enter your 6-digit authenticator code to continue.");
        setLoading(false);
        return;
      }
      if (!res.ok) {
        toast.error(json.message ?? "Login failed");
        setLoading(false);
        return;
      }
      toast.success("Welcome back to The Royal Heritage");
      router.replace("/dashboard");
    } catch {
      toast.error("Network error. Please try again.");
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-cream">
      {/* ── LEFT HERITAGE SHOWCASE PANEL ── */}
      <section className="hidden lg:flex lg:col-span-7 relative overflow-hidden bg-gradient-to-br from-navy-900 via-navy-800 to-navy-700 text-white flex-col justify-between p-12">
        {/* Decorative Ambient Gold Glow & Corner Borders */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -left-24 w-96 h-96 rounded-full bg-gold-500/15 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-32 -right-24 w-[28rem] h-[28rem] rounded-full bg-gold-500/10 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-6 border border-gold-500/20 rounded-3xl"
        />

        {/* Top Tag */}
        <div className="relative z-10 flex items-center justify-between">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/5 border border-gold-400/30 text-gold-300 text-xs tracking-wider uppercase">
            <Sparkles size={13} className="text-gold-400" />
            Property Management &amp; GST Suite
          </div>
          <span className="text-xs text-gold-200/70 font-mono">
            GSTIN · 21GREPP9662L1Z6
          </span>
        </div>

        {/* Centerpiece Crest */}
        <div className="relative z-10 max-w-lg mx-auto text-center space-y-6 py-8">
          <div className="relative inline-block">
            <div className="absolute -inset-2 rounded-3xl bg-gradient-to-tr from-gold-600/40 via-gold-300/20 to-gold-500/40 blur-md" />
            <Image
              src="/logos/logo-dark.jpg"
              alt="The Royal Heritage"
              width={128}
              height={128}
              className="relative rounded-2xl border-2 border-gold-400/60 shadow-2xl object-cover"
              priority
            />
          </div>

          <div className="space-y-2">
            <h1 className="font-serif text-4xl xl:text-5xl font-bold tracking-wide text-gold-100">
              THE ROYAL HERITAGE
            </h1>
            <div className="flex items-center justify-center gap-3">
              <span className="h-px w-10 bg-gold-500/60" />
              <p className="text-gold-400 text-xs uppercase tracking-[0.28em] font-medium">
                Luxury Stays, Royal Experiences
              </p>
              <span className="h-px w-10 bg-gold-500/60" />
            </div>
          </div>

          <p className="text-sm text-navy-100/85 leading-relaxed max-w-md mx-auto">
            Unified front-desk operations, real-time 3-floor room matrix, inventory alerts, and
            GST-compliant tax invoicing built exclusively for The Royal Heritage.
          </p>

          {/* Property Highlights */}
          <div className="grid grid-cols-3 gap-3 pt-4 text-left">
            <div className="rounded-2xl bg-white/5 border border-white/10 p-3.5 backdrop-blur-sm">
              <Building2 size={16} className="text-gold-400 mb-1.5" />
              <p className="text-sm font-semibold text-white">15 Rooms</p>
              <p className="text-[11px] text-navy-200">3 Floors · Std, Deluxe &amp; Suite</p>
            </div>
            <div className="rounded-2xl bg-white/5 border border-white/10 p-3.5 backdrop-blur-sm">
              <Receipt size={16} className="text-gold-400 mb-1.5" />
              <p className="text-sm font-semibold text-white">GST Ready</p>
              <p className="text-[11px] text-navy-200">CGST / SGST &amp; IGST PDFs</p>
            </div>
            <div className="rounded-2xl bg-white/5 border border-white/10 p-3.5 backdrop-blur-sm">
              <ShieldCheck size={16} className="text-gold-400 mb-1.5" />
              <p className="text-sm font-semibold text-white">Secured</p>
              <p className="text-[11px] text-navy-200">AES-256-GCM &amp; TOTP 2FA</p>
            </div>
          </div>
        </div>

        {/* Bottom Location & Compliance */}
        <div className="relative z-10 flex items-center justify-between text-xs text-navy-200 border-t border-white/10 pt-5">
          <span className="flex items-center gap-1.5">
            <MapPin size={13} className="text-gold-400 shrink-0" />
            KIIT Road, Patia, Bhubaneswar – 751024, Odisha
          </span>
          <span className="text-gold-300/80">DPDP Act 2023 Compliant</span>
        </div>
      </section>

      {/* ── RIGHT SIGN-IN PANEL ── */}
      <section className="lg:col-span-5 flex flex-col justify-center items-center p-6 sm:p-10 relative">
        {/* Subtle background accents */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 right-0 w-72 h-72 rounded-full bg-gold-200/30 blur-3xl"
        />

        <div className="w-full max-w-md relative z-10 space-y-6">
          {/* Mobile Brand Header */}
          <div className="flex flex-col items-center text-center lg:hidden">
            <Image
              src="/logos/logo-dark.jpg"
              alt="The Royal Heritage"
              width={80}
              height={80}
              className="rounded-2xl border-2 border-gold-500/60 shadow-lg object-cover"
              priority
            />
            <h1 className="font-serif text-2xl font-bold text-navy-800 mt-3">
              The Royal Heritage
            </h1>
            <p className="text-gold-700 text-[11px] uppercase tracking-[0.2em]">
              Luxury Stays, Royal Experiences
            </p>
          </div>

          {/* Auth Card */}
          <div className="bg-white rounded-3xl shadow-xl border border-gold-200/70 overflow-hidden">
            {/* Gold & Navy Accent Top Strip */}
            <div className="h-1.5 bg-gradient-to-r from-navy-700 via-gold-500 to-navy-700" />

            <div className="p-7 sm:p-9 space-y-6">
              <div className="space-y-1.5">
                <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-gold-700 bg-gold-50 border border-gold-200 px-2.5 py-0.5 rounded-full">
                  <Shield size={11} /> Staff Portal Access
                </div>
                <h2 className="font-serif text-2xl font-bold text-navy-800">
                  Welcome Back
                </h2>
                <p className="text-xs text-muted-foreground">
                  Sign in to manage rooms, reservations, billing &amp; housekeeping.
                </p>
              </div>

              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
                {/* Username */}
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wide text-navy-700 mb-1.5">
                    Username or Email
                  </label>
                  <div className="relative">
                    <User
                      size={16}
                      className="absolute left-3.5 top-1/2 -translate-y-1/2 text-navy-400"
                    />
                    <input
                      {...register("username")}
                      type="text"
                      autoComplete="username"
                      className="w-full border border-gray-200 bg-gray-50/60 focus:bg-white rounded-xl pl-10 pr-4 py-2.5 text-sm text-navy-800 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-gold-500/60 focus:border-gold-500 transition-all"
                      placeholder="admin"
                    />
                  </div>
                  {errors.username && (
                    <p className="text-red-500 text-xs mt-1">{errors.username.message}</p>
                  )}
                </div>

                {/* Password */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-xs font-semibold uppercase tracking-wide text-navy-700">
                      Password
                    </label>
                    <Link
                      href="/forgot-password"
                      className="text-xs font-medium text-gold-700 hover:text-navy-700 hover:underline transition-colors"
                    >
                      Forgot password?
                    </Link>
                  </div>
                  <div className="relative">
                    <Lock
                      size={16}
                      className="absolute left-3.5 top-1/2 -translate-y-1/2 text-navy-400"
                    />
                    <input
                      {...register("password")}
                      type={showPassword ? "text" : "password"}
                      autoComplete="current-password"
                      className="w-full border border-gray-200 bg-gray-50/60 focus:bg-white rounded-xl pl-10 pr-11 py-2.5 text-sm text-navy-800 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-gold-500/60 focus:border-gold-500 transition-all"
                      placeholder="••••••••"
                    />
                    <button
                      type="button"
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-navy-700 p-1 rounded-md transition-colors"
                      onClick={() => setShowPassword((v) => !v)}
                      tabIndex={-1}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                    >
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                  {errors.password && (
                    <p className="text-red-500 text-xs mt-1">{errors.password.message}</p>
                  )}
                </div>

                {/* TOTP (shown when 2FA is enabled on account) */}
                {requireTotp && (
                  <div className="bg-navy-50/80 border border-navy-200 rounded-xl p-3.5 space-y-2 animate-fade-in">
                    <label className="block text-xs font-semibold text-navy-700 flex items-center gap-1.5">
                      <ShieldCheck size={14} className="text-gold-600" />
                      Two-Factor Authenticator Code
                    </label>
                    <input
                      {...register("totpCode")}
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      className="w-full border border-navy-200 bg-white rounded-lg px-3 py-2 text-center text-base font-mono tracking-[0.4em] focus:outline-none focus:ring-2 focus:ring-gold-500"
                      placeholder="000000"
                    />
                  </div>
                )}

                {/* Submit Button */}
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-gradient-to-r from-navy-700 via-navy-800 to-navy-700 hover:from-navy-800 hover:to-navy-900 text-white rounded-xl py-3 font-semibold text-sm shadow-lg shadow-navy-700/20 transition-all disabled:opacity-60 flex items-center justify-center gap-2 group"
                >
                  {loading ? (
                    <>
                      <Loader2 size={16} className="animate-spin text-gold-400" />
                      Signing in…
                    </>
                  ) : (
                    <>
                      Sign In to Dashboard
                      <ArrowRight
                        size={16}
                        className="text-gold-400 group-hover:translate-x-0.5 transition-transform"
                      />
                    </>
                  )}
                </button>
              </form>

              <div className="pt-4 border-t border-gray-100 flex items-center justify-between text-[11px] text-muted-foreground">
                <span className="flex items-center gap-1">
                  <ShieldCheck size={12} className="text-emerald-600" />
                  Role-Based Access Control
                </span>
                <span>Session Timeout: 8h</span>
              </div>
            </div>
          </div>

          <p className="text-center text-xs text-muted-foreground">
            © {new Date().getFullYear()} The Royal Heritage · Patia, Bhubaneswar · +91 78540 23335
          </p>
        </div>
      </section>
    </main>
  );
}
