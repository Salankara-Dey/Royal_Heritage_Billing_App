import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, ShieldCheck } from "lucide-react";

export default function ForgotPasswordPage() {
  return (
    <main className="min-h-screen bg-navy-800 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl p-8 space-y-5">
        <div className="flex flex-col items-center text-center">
          <Image
            src="/logos/logo-dark.jpg"
            alt="The Royal Heritage"
            width={72}
            height={72}
            className="rounded-xl object-cover mb-3"
          />
          <h1 className="font-serif text-xl text-navy-700 font-bold">Password Reset</h1>
          <p className="text-xs text-muted-foreground mt-1">
            The Royal Heritage Hotel Management System
          </p>
        </div>

        <div className="bg-navy-50 border border-navy-200 rounded-xl p-4 flex items-start gap-3 text-sm text-navy-700">
          <ShieldCheck size={20} className="text-navy-600 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-medium">Admin-Verified Reset Required</p>
            <p className="text-xs text-muted-foreground leading-relaxed">
              For property security and audit compliance, staff passwords can only be reset by a system
              Administrator under <strong>Settings → Staff Accounts</strong>.
            </p>
          </div>
        </div>

        <div className="text-xs text-muted-foreground space-y-1 border-t pt-4">
          <p><strong>Property Admin Desk:</strong> +91 78540 23335</p>
          <p><strong>Email:</strong> stayroyalheritage@gmail.com</p>
        </div>

        <Link
          href="/login"
          className="w-full inline-flex items-center justify-center gap-2 bg-navy-700 hover:bg-navy-800 text-white rounded-lg py-2.5 text-sm font-medium transition-colors"
        >
          <ArrowLeft size={14} /> Back to Staff Sign In
        </Link>
      </div>
    </main>
  );
}
