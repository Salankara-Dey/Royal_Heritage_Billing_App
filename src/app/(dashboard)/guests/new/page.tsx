"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Loader2, User, Phone, Mail, MapPin, CreditCard, Globe, Shield } from "lucide-react";

const GuestFormSchema = z.object({
  name:          z.string().min(2, "Name must be at least 2 characters"),
  mobile:        z.string().regex(/^[6-9]\d{9}$/, "Enter valid 10-digit mobile number"),
  email:         z.string().email("Invalid email").optional().or(z.literal("")),
  address:       z.string().optional(),
  city:          z.string().optional(),
  state:         z.string().optional(),
  pincode:       z.string().regex(/^\d{6}$/, "Invalid pincode").optional().or(z.literal("")),
  nationality:   z.string().default("Indian"),
  guestType:     z.enum(["DOMESTIC", "FOREIGN"]).default("DOMESTIC"),
  gstin:         z.string().optional().or(z.literal("")),
  purposeOfVisit:z.string().optional(),
  idType:        z.enum(["AADHAAR","PAN","PASSPORT","DRIVING_LICENSE","VOTER_ID","OTHER"]).optional(),
  idNumberMasked:z.string().optional(),
  consentGiven:  z.boolean().refine(v => v === true, "Guest consent is required"),
  // Foreign guest extras
  passportNumber: z.string().optional(),
  visaNumber:     z.string().optional(),
  portOfEntry:    z.string().optional(),
  nextDestination:z.string().optional(),
});

type GuestFormData = z.infer<typeof GuestFormSchema>;

export default function NewGuestPage() {
  const router = useRouter();
  const [loading, setLoading]         = useState(false);
  const [lookupLoading, setLookupLoading] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<GuestFormData>({
    resolver: zodResolver(GuestFormSchema),
    defaultValues: { guestType: "DOMESTIC", nationality: "Indian" },
  });

  const guestType = watch("guestType");

  // Returning guest lookup by mobile
  const handleMobileLookup = async (mobile: string) => {
    if (mobile.length !== 10) return;
    setLookupLoading(true);
    try {
      const res  = await fetch(`/api/guests?q=${mobile}`);
      const data = await res.json();
      if (data.length > 0) {
        const g = data[0];
        setValue("name",    g.name);
        setValue("email",   g.email  ?? "");
        setValue("address", g.address ?? "");
        setValue("city",    g.city    ?? "");
        setValue("state",   g.state   ?? "");
        setValue("pincode", g.pincode ?? "");
        toast.success(`Returning guest found: ${g.name}`);
      }
    } catch { /* ignore */ }
    finally { setLookupLoading(false); }
  };

  const onSubmit = async (data: GuestFormData) => {
    setLoading(true);
    try {
      const res = await fetch("/api/guests", {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify(data),
      });
      const json = await res.json();
      if (!res.ok) { toast.error(json.message ?? "Failed to register guest"); return; }
      toast.success("Guest registered successfully!");
      router.push(`/guests/${json.id}`);
    } catch {
      toast.error("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-fade-in">
      <div>
        <h1 className="font-serif text-2xl text-navy-700">Register New Guest</h1>
        <p className="text-muted-foreground text-sm">Enter mobile number to auto-fill returning guest details</p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6" noValidate>

        {/* ── Personal Info ── */}
        <section className="bg-white rounded-2xl border shadow-sm p-6 space-y-4">
          <h2 className="font-semibold text-navy-700 flex items-center gap-2">
            <User size={16} /> Personal Information
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Mobile first for returning guest lookup */}
            <div>
              <label className="form-label">Mobile Number *</label>
              <div className="relative">
                <input
                  {...register("mobile")}
                  type="tel"
                  maxLength={10}
                  placeholder="9876543210"
                  className="form-input pr-20"
                  onChange={e => {
                    register("mobile").onChange(e);
                    handleMobileLookup(e.target.value);
                  }}
                />
                {lookupLoading && (
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">
                    Looking up…
                  </span>
                )}
              </div>
              {errors.mobile && <p className="form-error">{errors.mobile.message}</p>}
            </div>

            <div>
              <label className="form-label">Full Name *</label>
              <input {...register("name")} type="text" className="form-input" placeholder="Arjun Kumar Ram" />
              {errors.name && <p className="form-error">{errors.name.message}</p>}
            </div>

            <div>
              <label className="form-label">Email</label>
              <input {...register("email")} type="email" className="form-input" placeholder="guest@email.com" />
            </div>

            <div>
              <label className="form-label">Guest Type *</label>
              <select {...register("guestType")} className="form-input">
                <option value="DOMESTIC">Domestic (Indian)</option>
                <option value="FOREIGN">Foreign National</option>
              </select>
            </div>

            <div>
              <label className="form-label">Nationality</label>
              <input {...register("nationality")} type="text" className="form-input" placeholder="Indian" />
            </div>

            <div>
              <label className="form-label">Purpose of Visit</label>
              <select {...register("purposeOfVisit")} className="form-input">
                <option value="">Select…</option>
                <option value="Business">Business</option>
                <option value="Tourism">Tourism</option>
                <option value="Medical">Medical</option>
                <option value="Education">Education</option>
                <option value="Transit">Transit</option>
                <option value="Personal">Personal</option>
              </select>
            </div>
          </div>
        </section>

        {/* ── Address ── */}
        <section className="bg-white rounded-2xl border shadow-sm p-6 space-y-4">
          <h2 className="font-semibold text-navy-700 flex items-center gap-2">
            <MapPin size={16} /> Address
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="form-label">Street Address</label>
              <input {...register("address")} type="text" className="form-input" />
            </div>
            <div>
              <label className="form-label">City</label>
              <input {...register("city")} type="text" className="form-input" />
            </div>
            <div>
              <label className="form-label">State</label>
              <input {...register("state")} type="text" className="form-input" />
            </div>
            <div>
              <label className="form-label">Pincode</label>
              <input {...register("pincode")} type="text" maxLength={6} className="form-input" />
              {errors.pincode && <p className="form-error">{errors.pincode.message}</p>}
            </div>
            <div>
              <label className="form-label">GSTIN (Business Guests)</label>
              <input
                {...register("gstin")}
                type="text"
                className="form-input font-mono uppercase"
                placeholder="21AAAAA0000A1Z5"
                maxLength={15}
              />
            </div>
          </div>
        </section>

        {/* ── ID Proof ── */}
        <section className="bg-white rounded-2xl border shadow-sm p-6 space-y-4">
          <h2 className="font-semibold text-navy-700 flex items-center gap-2">
            <CreditCard size={16} /> Identity Document
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="form-label">ID Type</label>
              <select {...register("idType")} className="form-input">
                <option value="">Select ID type</option>
                <option value="AADHAAR">Aadhaar Card</option>
                <option value="PAN">PAN Card</option>
                <option value="PASSPORT">Passport</option>
                <option value="DRIVING_LICENSE">Driving License</option>
                <option value="VOTER_ID">Voter ID</option>
                <option value="OTHER">Other</option>
              </select>
            </div>
            <div>
              <label className="form-label">ID Number (last 4 digits for Aadhaar)</label>
              <input
                {...register("idNumberMasked")}
                type="text"
                className="form-input font-mono"
                placeholder="XXXX"
                maxLength={20}
              />
            </div>
            <div className="md:col-span-2">
              <label className="form-label">ID Document Upload</label>
              <div className="border-2 border-dashed rounded-xl p-6 text-center text-muted-foreground text-sm">
                <Shield size={24} className="mx-auto mb-2 text-muted-foreground" />
                <p>Drag & drop ID image here, or click to browse</p>
                <p className="text-xs mt-1">Stored encrypted · Access restricted to Admin & Manager</p>
                <input type="file" accept="image/*,.pdf" className="hidden" />
              </div>
            </div>
          </div>
        </section>

        {/* ── Foreign Guest Section ── */}
        {guestType === "FOREIGN" && (
          <section className="bg-amber-50 border border-amber-300 rounded-2xl p-6 space-y-4">
            <h2 className="font-semibold text-amber-800 flex items-center gap-2">
              <Globe size={16} /> Foreign Guest Details (Form C)
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="form-label">Passport Number</label>
                <input {...register("passportNumber")} type="text" className="form-input font-mono uppercase" />
              </div>
              <div>
                <label className="form-label">Visa Number</label>
                <input {...register("visaNumber")} type="text" className="form-input font-mono" />
              </div>
              <div>
                <label className="form-label">Port of Entry</label>
                <input {...register("portOfEntry")} type="text" className="form-input" placeholder="e.g. IGI Airport, New Delhi" />
              </div>
              <div>
                <label className="form-label">Next Destination</label>
                <input {...register("nextDestination")} type="text" className="form-input" />
              </div>
            </div>
          </section>
        )}

        {/* ── Consent ── */}
        <section className="bg-white rounded-2xl border shadow-sm p-6">
          <label className="flex items-start gap-3 cursor-pointer">
            <input
              {...register("consentGiven")}
              type="checkbox"
              className="mt-0.5 w-4 h-4 accent-navy-700"
            />
            <span className="text-sm text-navy-700">
              I confirm that the guest has been informed that their personal data (name, mobile, ID details)
              will be collected and stored securely for hotel records, as required by law, and may be shared
              with government authorities on request. The guest consents to this collection under the
              <strong> Digital Personal Data Protection Act, 2023</strong>.
            </span>
          </label>
          {errors.consentGiven && (
            <p className="form-error mt-2">{errors.consentGiven.message}</p>
          )}
        </section>

        {/* ── Actions ── */}
        <div className="flex justify-end gap-3">
          <button
            type="button"
            onClick={() => router.back()}
            className="px-6 py-2.5 border rounded-xl text-sm text-navy-700 hover:bg-navy-50 transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={loading}
            className="px-8 py-2.5 bg-navy-700 hover:bg-navy-800 text-white rounded-xl text-sm font-medium transition-colors disabled:opacity-60 flex items-center gap-2"
          >
            {loading && <Loader2 size={14} className="animate-spin" />}
            Register Guest
          </button>
        </div>
      </form>
    </div>
  );
}
