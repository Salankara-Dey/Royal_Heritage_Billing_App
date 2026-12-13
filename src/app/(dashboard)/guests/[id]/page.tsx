"use client";

import { useEffect, useState, use } from "react";
import Link from "next/link";
import { ArrowLeft, ShieldCheck, Globe, Loader2 } from "lucide-react";
import { toast } from "sonner";

export default function GuestDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [guest, setGuest] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("");
  const [state, setState] = useState("");
  const [gstin, setGstin] = useState("");
  const [idType, setIdType] = useState("");
  const [idNumberMasked, setIdNumberMasked] = useState("");

  useEffect(() => {
    fetch(`/api/guests/${id}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((g) => {
        if (g) {
          setGuest(g);
          setName(g.name ?? "");
          setEmail(g.email ?? "");
          setAddress(g.address ?? "");
          setCity(g.city ?? "");
          setState(g.state ?? "");
          setGstin(g.gstin ?? "");
          setIdType(g.idType ?? "");
          setIdNumberMasked(g.idNumberMasked ?? "");
        }
      })
      .finally(() => setLoading(false));
  }, [id]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch(`/api/guests/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email: email || "",
          address,
          city,
          state,
          gstin: gstin || "",
          idType: idType || undefined,
          idNumberMasked: idNumberMasked || undefined,
        }),
      });
      const j = await res.json();
      if (!res.ok) { toast.error(j.message ?? "Update failed"); return; }
      setGuest((prev: any) => ({ ...prev, ...j }));
      toast.success("Guest profile updated");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="py-12 text-center text-muted-foreground">Loading guest profile…</div>;
  if (!guest) return <div className="py-12 text-center text-red-600">Guest not found.</div>;

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link href="/guests" className="p-2 border rounded-lg hover:bg-gray-100">
            <ArrowLeft size={16} />
          </Link>
          <div>
            <h1 className="font-serif text-2xl text-navy-700">{guest.name}</h1>
            <p className="text-sm text-muted-foreground">
              +91 {guest.mobile} · {guest.nationality} ·{" "}
              {guest.consentGiven ? "DPDP 2023 Consent Recorded" : "Consent Pending"}
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs bg-emerald-50 text-emerald-700 border border-emerald-200">
          <ShieldCheck size={14} /> Privacy Protected
        </span>
      </div>

      <form onSubmit={handleSave} className="bg-white rounded-2xl border shadow-sm p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="form-label">Full Name</label>
          <input value={name} onChange={(e) => setName(e.target.value)} className="form-input" required />
        </div>
        <div>
          <label className="form-label">Email</label>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="form-input" />
        </div>
        <div className="md:col-span-2">
          <label className="form-label">Address</label>
          <input value={address} onChange={(e) => setAddress(e.target.value)} className="form-input" />
        </div>
        <div>
          <label className="form-label">City</label>
          <input value={city} onChange={(e) => setCity(e.target.value)} className="form-input" />
        </div>
        <div>
          <label className="form-label">State</label>
          <input value={state} onChange={(e) => setState(e.target.value)} className="form-input" />
        </div>
        <div>
          <label className="form-label">GSTIN</label>
          <input value={gstin} onChange={(e) => setGstin(e.target.value.toUpperCase())} className="form-input font-mono" />
        </div>
        <div>
          <label className="form-label">ID Type &amp; Masked Number</label>
          <div className="flex gap-2">
            <select value={idType} onChange={(e) => setIdType(e.target.value)} className="form-input w-40">
              <option value="">Select…</option>
              <option value="AADHAAR">Aadhaar</option>
              <option value="PAN">PAN</option>
              <option value="PASSPORT">Passport</option>
              <option value="DRIVING_LICENSE">Driving License</option>
              <option value="VOTER_ID">Voter ID</option>
            </select>
            <input
              value={idNumberMasked}
              onChange={(e) => setIdNumberMasked(e.target.value)}
              placeholder="Last 4 digits"
              className="form-input font-mono flex-1"
            />
          </div>
        </div>

        {guest.guestType === "FOREIGN" && (
          <div className="md:col-span-2 bg-amber-50 border border-amber-200 rounded-xl p-4 text-xs space-y-1">
            <p className="font-semibold text-amber-800 flex items-center gap-1"><Globe size={13} /> Form C Details</p>
            <p>Passport: {guest.passportNumber || "—"} | Visa: {guest.visaNumber || "—"}</p>
            <p>Port of Entry: {guest.portOfEntry || "—"} | Next Destination: {guest.nextDestination || "—"}</p>
          </div>
        )}

        <div className="md:col-span-2 flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="bg-navy-700 hover:bg-navy-800 text-white text-sm px-5 py-2 rounded-lg flex items-center gap-2"
          >
            {saving && <Loader2 size={14} className="animate-spin" />}
            Save Profile
          </button>
        </div>
      </form>

      <div className="bg-white rounded-2xl border shadow-sm overflow-hidden">
        <div className="p-4 border-b font-semibold text-navy-700 text-sm">Stay History</div>
        <table className="w-full text-sm">
          <thead className="bg-navy-700 text-gold-100 text-xs uppercase">
            <tr>
              <th className="px-4 py-2.5 text-left">Booking Ref</th>
              <th className="px-4 py-2.5 text-left">Room</th>
              <th className="px-4 py-2.5 text-left">Dates</th>
              <th className="px-4 py-2.5 text-left">Status</th>
              <th className="px-4 py-2.5 text-left">Invoice</th>
            </tr>
          </thead>
          <tbody>
            {guest.reservations.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-center text-muted-foreground">No stays yet.</td>
              </tr>
            ) : (
              guest.reservations.map((r: any) => (
                <tr key={r.id} className="border-b">
                  <td className="px-4 py-2.5 font-mono text-xs">{r.bookingRef}</td>
                  <td className="px-4 py-2.5">{r.room.number} · {r.room.roomType.name}</td>
                  <td className="px-4 py-2.5 text-xs">
                    {new Date(r.checkInDate).toLocaleDateString("en-IN")} → {new Date(r.checkOutDate).toLocaleDateString("en-IN")}
                  </td>
                  <td className="px-4 py-2.5 text-xs">{r.status}</td>
                  <td className="px-4 py-2.5 text-xs">
                    {r.invoice ? (
                      <Link href={`/billing?invoice=${r.invoice.id}`} className="text-navy-700 underline">
                        {r.invoice.invoiceNumber} (₹{Number(r.invoice.grandTotal).toLocaleString("en-IN")})
                      </Link>
                    ) : (
                      "—"
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
