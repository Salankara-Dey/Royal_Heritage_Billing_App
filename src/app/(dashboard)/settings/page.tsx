"use client";

import { useState, useEffect, useCallback, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { Shield, KeyRound, Download, UserPlus, Loader2, ShieldCheck, Database, RefreshCw } from "lucide-react";
import { apiFetchJson } from "@/lib/net/api-fetch";

const TABS = [
  { id: "hotel",    label: "Hotel Profile" },
  { id: "rooms",    label: "Room Types & Tariffs" },
  { id: "tax",      label: "Tax & GST" },
  { id: "invoice",  label: "Invoice" },
  { id: "users",    label: "Staff Accounts" },
  { id: "security", label: "Security & 2FA" },
  { id: "backup",   label: "Backup" },
];

function SettingsContent() {
  const searchParams = useSearchParams();
  const [tab, setTab] = useState(searchParams.get("tab") ?? "hotel");
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Hotel & invoice settings state
  const [settingsForm, setSettingsForm] = useState<Record<string, string>>({});

  // Password change state
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");

  // TOTP 2FA state
  const [totpQr, setTotpQr] = useState("");
  const [totpSecret, setTotpSecret] = useState("");
  const [totpCode, setTotpCode] = useState("");

  // New staff state
  const [staffUsername, setStaffUsername] = useState("");
  const [staffName, setStaffName] = useState("");
  const [staffEmail, setStaffEmail] = useState("");
  const [staffPassword, setStaffPassword] = useState("");
  const [staffRole, setStaffRole] = useState("FRONT_DESK");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { res, data: d } = await apiFetchJson<any>("/api/settings", { cache: "no-store" });
      if (res.ok && d) {
        setData(d);
        setSettingsForm(d.settings ?? {});
      } else {
        toast.error(d?.message ?? "Could not load settings");
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Network error loading settings");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const saveSettings = async (keys: string[]) => {
    setSaving(true);
    try {
      const values: Record<string, string> = {};
      for (const k of keys) values[k] = settingsForm[k] ?? "";
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ section: "SETTINGS", values }),
      });
      const j = await res.json();
      if (!res.ok) { toast.error(j.message ?? "Save failed"); return; }
      toast.success("Settings saved");
      load();
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateRoomType = async (rt: any) => {
    const res = await fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        section: "ROOM_TYPE",
        id: rt.id,
        baseRate: rt.baseRate,
        gstRatePercent: rt.gstRatePercent,
        maxOccupancy: rt.maxOccupancy,
      }),
    });
    const j = await res.json();
    if (!res.ok) { toast.error(j.message ?? "Failed to update tariff"); return; }
    toast.success(`Updated ${rt.name} tariff`);
    load();
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ section: "CHANGE_PASSWORD", currentPassword, newPassword }),
    });
    const j = await res.json();
    if (!res.ok) { toast.error(j.message ?? "Failed to update password"); return; }
    toast.success("Password updated successfully!");
    setCurrentPassword("");
    setNewPassword("");
    load();
  };

  const handleSetupTotp = async () => {
    const res = await fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ section: "SETUP_TOTP" }),
    });
    const j = await res.json();
    if (res.ok) {
      setTotpQr(j.qrDataUrl);
      setTotpSecret(j.secret);
    }
  };

  const handleEnableTotp = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ section: "ENABLE_TOTP", code: totpCode }),
    });
    const j = await res.json();
    if (!res.ok) { toast.error(j.message ?? "Invalid 2FA code"); return; }
    toast.success("Two-Factor Authentication enabled!");
    setTotpQr("");
    setTotpCode("");
    load();
  };

  const handleDisableTotp = async () => {
    const res = await fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ section: "DISABLE_TOTP" }),
    });
    if (res.ok) {
      toast.success("Two-Factor Authentication disabled");
      load();
    }
  };

  const handleCreateStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        section: "CREATE_STAFF",
        username: staffUsername || undefined,
        name: staffName,
        email: staffEmail,
        password: staffPassword,
        role: staffRole,
      }),
    });
    const j = await res.json();
    if (!res.ok) { toast.error(j.message ?? "Could not create staff account"); return; }
    toast.success(`Staff account created for ${staffName}`);
    setStaffUsername("");
    setStaffName("");
    setStaffEmail("");
    setStaffPassword("");
    load();
  };

  const handleToggleStaff = async (u: any) => {
    const res = await fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ section: "TOGGLE_STAFF", userId: u.id, isActive: !u.isActive }),
    });
    const j = await res.json();
    if (!res.ok) { toast.error(j.message ?? "Action failed"); return; }
    toast.success(`${u.name} ${u.isActive ? "deactivated" : "activated"}`);
    load();
  };

  const handleDownloadBackup = async () => {
    const res = await fetch("/api/settings?action=backup");
    if (!res.ok) {
      const j = await res.json();
      toast.error(j.message ?? "Backup failed");
      return;
    }
    const blob = new Blob([JSON.stringify(await res.json(), null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `RoyalHeritage_Backup_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) return <div className="py-12 text-center text-muted-foreground">Loading settings…</div>;

  return (
    <div className="space-y-5 animate-fade-in">
      <div>
        <h1 className="font-serif text-2xl text-navy-700">Settings</h1>
        <p className="text-muted-foreground text-sm">
          Hotel configuration, tariffs, taxes, 2FA security and staff access
        </p>
      </div>

      <div className="flex flex-col md:flex-row gap-6">
        {/* Sidebar tabs */}
        <nav className="w-full md:w-52 shrink-0">
          <ul className="space-y-1 flex md:block overflow-x-auto gap-1">
            {TABS.map((t) => (
              <li key={t.id}>
                <button
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`w-full text-left px-3 py-2 text-sm rounded-lg whitespace-nowrap transition-colors ${
                    tab === t.id
                      ? "bg-navy-700 text-white font-medium"
                      : "hover:bg-navy-50 hover:text-navy-700"
                  }`}
                >
                  {t.label}
                </button>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex-1 bg-white rounded-2xl border shadow-sm p-6 space-y-6">
          {tab === "hotel" && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                saveSettings(["hotel_name", "hotel_tagline", "hotel_gstin", "hotel_phone", "hotel_email", "hotel_state", "hotel_address"]);
              }}
              className="grid grid-cols-1 md:grid-cols-2 gap-5"
            >
              <h2 className="md:col-span-2 font-semibold text-navy-700">Hotel Profile</h2>
              {[
                { label: "Hotel Name", key: "hotel_name" },
                { label: "Tagline",    key: "hotel_tagline" },
                { label: "GSTIN",      key: "hotel_gstin" },
                { label: "Phone",      key: "hotel_phone" },
                { label: "Email",      key: "hotel_email" },
                { label: "State",      key: "hotel_state" },
              ].map((f) => (
                <div key={f.key}>
                  <label className="block text-xs font-medium text-muted-foreground mb-1">{f.label}</label>
                  <input
                    type="text"
                    value={settingsForm[f.key] ?? ""}
                    onChange={(e) => setSettingsForm((p) => ({ ...p, [f.key]: e.target.value }))}
                    className="form-input"
                  />
                </div>
              ))}
              <div className="md:col-span-2">
                <label className="block text-xs font-medium text-muted-foreground mb-1">Address</label>
                <textarea
                  rows={3}
                  value={settingsForm.hotel_address ?? ""}
                  onChange={(e) => setSettingsForm((p) => ({ ...p, hotel_address: e.target.value }))}
                  className="form-input"
                />
              </div>
              <div className="md:col-span-2 flex justify-end">
                <button type="submit" disabled={saving} className="bg-navy-700 text-white text-sm px-6 py-2 rounded-lg flex items-center gap-2">
                  {saving && <Loader2 size={14} className="animate-spin" />} Save Profile
                </button>
              </div>
            </form>
          )}

          {tab === "rooms" && (
            <div className="space-y-4">
              <h2 className="font-semibold text-navy-700">Room Types &amp; Tariffs</h2>
              {(data?.roomTypes ?? []).map((rt: any) => (
                <div key={rt.id} className="border rounded-xl p-4 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
                  <div>
                    <div className="font-semibold text-navy-700">{rt.name}</div>
                    <div className="text-xs text-muted-foreground">{rt.description}</div>
                  </div>
                  <div>
                    <label className="text-xs text-muted-foreground">Base Tariff (₹)</label>
                    <input
                      type="number"
                      defaultValue={rt.baseRate}
                      onChange={(e) => (rt.baseRate = Number(e.target.value))}
                      className="form-input mt-1"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-muted-foreground">GST Rate (%)</label>
                    <input
                      type="number"
                      defaultValue={rt.gstRatePercent}
                      onChange={(e) => (rt.gstRatePercent = Number(e.target.value))}
                      className="form-input mt-1"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => handleUpdateRoomType(rt)}
                    className="bg-navy-700 text-white text-xs px-4 py-2.5 rounded-lg hover:bg-navy-800"
                  >
                    Update Tariff
                  </button>
                </div>
              ))}
            </div>
          )}

          {tab === "tax" && (
            <div className="space-y-4">
              <h2 className="font-semibold text-navy-700">Active Indian GST Slabs (DB Configured)</h2>
              <table className="w-full text-sm border rounded-xl overflow-hidden">
                <thead className="bg-navy-700 text-gold-100 text-xs uppercase">
                  <tr>
                    <th className="px-4 py-2.5 text-left">Slab Name</th>
                    <th className="px-4 py-2.5 text-left">CGST %</th>
                    <th className="px-4 py-2.5 text-left">SGST %</th>
                    <th className="px-4 py-2.5 text-left">IGST %</th>
                  </tr>
                </thead>
                <tbody>
                  {(data?.taxRates ?? []).map((t: any) => (
                    <tr key={t.id} className="border-b">
                      <td className="px-4 py-2.5">{t.name}</td>
                      <td className="px-4 py-2.5">{t.cgstPercent}%</td>
                      <td className="px-4 py-2.5">{t.sgstPercent}%</td>
                      <td className="px-4 py-2.5">{t.igstPercent}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {tab === "invoice" && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                saveSettings(["invoice_prefix", "checkin_time", "checkout_time", "invoice_terms"]);
              }}
              className="grid grid-cols-1 md:grid-cols-3 gap-4"
            >
              <h2 className="md:col-span-3 font-semibold text-navy-700">Invoice &amp; Timing Configuration</h2>
              <div>
                <label className="form-label">Invoice Prefix</label>
                <input
                  value={settingsForm.invoice_prefix ?? "RH"}
                  onChange={(e) => setSettingsForm((p) => ({ ...p, invoice_prefix: e.target.value }))}
                  className="form-input font-mono"
                />
              </div>
              <div>
                <label className="form-label">Standard Check-in</label>
                <input
                  value={settingsForm.checkin_time ?? "12:00"}
                  onChange={(e) => setSettingsForm((p) => ({ ...p, checkin_time: e.target.value }))}
                  className="form-input"
                />
              </div>
              <div>
                <label className="form-label">Standard Check-out</label>
                <input
                  value={settingsForm.checkout_time ?? "11:00"}
                  onChange={(e) => setSettingsForm((p) => ({ ...p, checkout_time: e.target.value }))}
                  className="form-input"
                />
              </div>
              <div className="md:col-span-3">
                <label className="form-label">Invoice Terms &amp; Conditions</label>
                <textarea
                  rows={4}
                  value={settingsForm.invoice_terms ?? ""}
                  onChange={(e) => setSettingsForm((p) => ({ ...p, invoice_terms: e.target.value }))}
                  className="form-input"
                />
              </div>
              <div className="md:col-span-3 flex justify-end">
                <button type="submit" className="bg-navy-700 text-white text-sm px-5 py-2 rounded-lg">Save Invoice Settings</button>
              </div>
            </form>
          )}

          {tab === "users" && (
            <div className="space-y-6">
              <h2 className="font-semibold text-navy-700">Staff Accounts &amp; RBAC</h2>
              <table className="w-full text-sm border rounded-xl overflow-hidden">
                <thead className="bg-navy-700 text-gold-100 text-xs uppercase">
                  <tr>
                    <th className="px-4 py-2.5 text-left">Username</th>
                    <th className="px-4 py-2.5 text-left">Name</th>
                    <th className="px-4 py-2.5 text-left">Email</th>
                    <th className="px-4 py-2.5 text-left">Role</th>
                    <th className="px-4 py-2.5 text-left">2FA</th>
                    <th className="px-4 py-2.5 text-left">Status</th>
                    <th className="px-4 py-2.5 text-left">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {(data?.staff ?? []).map((u: any) => (
                    <tr key={u.id} className="border-b">
                      <td className="px-4 py-2.5 font-mono text-xs">{u.username ?? "—"}</td>
                      <td className="px-4 py-2.5 font-medium">{u.name}</td>
                      <td className="px-4 py-2.5 text-xs">{u.email}</td>
                      <td className="px-4 py-2.5 text-xs">{u.role}</td>
                      <td className="px-4 py-2.5 text-xs">{u.mfaEnabled ? "Enabled" : "Off"}</td>
                      <td className="px-4 py-2.5 text-xs">{u.isActive ? "Active" : "Disabled"}</td>
                      <td className="px-4 py-2.5">
                        <button
                          type="button"
                          onClick={() => handleToggleStaff(u)}
                          className="text-xs text-navy-600 hover:underline"
                        >
                          {u.isActive ? "Disable" : "Enable"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {data?.currentUser?.role === "ADMIN" && (
                <form onSubmit={handleCreateStaff} className="border-t pt-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <h3 className="sm:col-span-2 font-medium text-navy-700 flex items-center gap-1.5 text-sm">
                    <UserPlus size={14} /> Add Staff User
                  </h3>
                  <input value={staffUsername} onChange={(e) => setStaffUsername(e.target.value)} placeholder="Username (e.g. frontdesk1)" className="form-input" />
                  <input required value={staffName} onChange={(e) => setStaffName(e.target.value)} placeholder="Full Name" className="form-input" />
                  <input required type="email" value={staffEmail} onChange={(e) => setStaffEmail(e.target.value)} placeholder="Email" className="form-input" />
                  <input required type="password" minLength={8} value={staffPassword} onChange={(e) => setStaffPassword(e.target.value)} placeholder="Initial Password (8+ chars)" className="form-input" />
                  <select value={staffRole} onChange={(e) => setStaffRole(e.target.value)} className="form-input">
                    <option value="FRONT_DESK">Front Desk</option>
                    <option value="MANAGER">Manager</option>
                    <option value="HOUSEKEEPING">Housekeeping</option>
                    <option value="ACCOUNTANT">Accountant</option>
                    <option value="ADMIN">Admin</option>
                  </select>
                  <div className="sm:col-span-2 flex justify-end">
                    <button type="submit" className="bg-navy-700 text-white text-sm px-5 py-2 rounded-lg">Create Staff Account</button>
                  </div>
                </form>
              )}
            </div>
          )}

          {tab === "security" && (
            <div className="space-y-6">
              {/* Connection & Persistent Key Diagnostics */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-semibold text-navy-700 text-sm flex items-center gap-2">
                    <Database size={15} /> Persistent Connection &amp; Key Management Status
                  </h2>
                  <button
                    type="button"
                    onClick={load}
                    className="text-xs font-medium text-navy-700 hover:underline inline-flex items-center gap-1"
                  >
                    <RefreshCw size={12} /> Re-verify
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div className="bg-white rounded-lg border border-slate-200 p-3">
                    <div className="text-slate-500">Database Connection</div>
                    <div className="mt-1 font-semibold flex items-center gap-1.5 text-slate-900">
                      <span
                        className={`w-2 h-2 rounded-full ${
                          data?.systemStatus?.database?.connected ? "bg-emerald-500" : "bg-rose-500"
                        }`}
                      />
                      {data?.systemStatus?.database?.connected ? "Connected (Auto-Persisted)" : "Reconnecting"}
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
                      Provider: {data?.systemStatus?.database?.provider ?? "unknown"} · {data?.systemStatus?.database?.latencyMs ?? 0} ms
                    </div>
                  </div>
                  <div className="bg-white rounded-lg border border-slate-200 p-3">
                    <div className="text-slate-500">Authentication Signing Key</div>
                    <div className="mt-1 font-semibold flex items-center gap-1.5 text-slate-900">
                      <ShieldCheck size={14} className={data?.systemStatus?.security?.authSecretPersisted ? "text-emerald-600" : "text-amber-600"} />
                      {data?.systemStatus?.security?.authSecretPersisted ? "Persisted (256-bit HS256)" : "Environment Fallback"}
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-500">
                      Reused across logins &amp; restarts
                    </div>
                  </div>
                  <div className="bg-white rounded-lg border border-slate-200 p-3">
                    <div className="text-slate-500">AES-256-GCM Encryption Key</div>
                    <div className="mt-1 font-semibold flex items-center gap-1.5 text-slate-900">
                      <ShieldCheck size={14} className={data?.systemStatus?.security?.encryptionKeyPersisted ? "text-emerald-600" : "text-amber-600"} />
                      {data?.systemStatus?.security?.encryptionKeyPersisted ? "Persisted (HKDF-SHA256)" : "Environment Fallback"}
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-500 font-mono">
                      Key ID: {data?.systemStatus?.security?.keyFingerprint ?? "—"}
                    </div>
                  </div>
                </div>
              </div>

              {/* Change password */}
              <form onSubmit={handleChangePassword} className="space-y-3 border-b pb-6">
                <h2 className="font-semibold text-navy-700 flex items-center gap-2">
                  <KeyRound size={16} /> Change Password
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="password"
                    required
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="Current password"
                    className="form-input"
                  />
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="New password (min 8 chars)"
                    className="form-input"
                  />
                </div>
                <button type="submit" className="bg-navy-700 text-white text-sm px-5 py-2 rounded-lg">
                  Update Password
                </button>
              </form>

              {/* TOTP 2FA */}
              <div className="space-y-3 border-b pb-6">
                <h2 className="font-semibold text-navy-700 flex items-center gap-2">
                  <Shield size={16} /> Two-Factor Authentication (TOTP Authenticator App)
                </h2>
                {data?.currentUser?.mfaEnabled ? (
                  <div className="flex items-center justify-between bg-emerald-50 border border-emerald-200 rounded-xl p-4">
                    <span className="text-sm text-emerald-800 font-medium">2FA is active on your account.</span>
                    <button type="button" onClick={handleDisableTotp} className="text-xs text-red-600 hover:underline font-medium">
                      Disable 2FA
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <p className="text-xs text-muted-foreground">
                      Protect your account with Google Authenticator, Authy, or Microsoft Authenticator.
                    </p>
                    {!totpQr ? (
                      <button type="button" onClick={handleSetupTotp} className="bg-navy-700 text-white text-sm px-4 py-2 rounded-lg">
                        Setup Authenticator App
                      </button>
                    ) : (
                      <form onSubmit={handleEnableTotp} className="flex flex-col sm:flex-row gap-4 items-center bg-gray-50 p-4 rounded-xl border">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={totpQr} alt="2FA QR Code" className="w-40 h-40 rounded-lg border bg-white" />
                        <div className="space-y-2 flex-1">
                          <p className="text-xs">Scan this QR code, or manually enter secret: <code className="font-mono bg-white px-1.5 py-0.5 border rounded">{totpSecret}</code></p>
                          <div className="flex gap-2">
                            <input
                              type="text"
                              maxLength={6}
                              required
                              value={totpCode}
                              onChange={(e) => setTotpCode(e.target.value)}
                              placeholder="Enter 6-digit code"
                              className="form-input w-44 font-mono"
                            />
                            <button type="submit" className="bg-emerald-600 text-white text-sm px-4 py-2 rounded-lg">
                              Verify &amp; Enable
                            </button>
                          </div>
                        </div>
                      </form>
                    )}
                  </div>
                )}
              </div>

              {/* Recent Audit Logs */}
              {(data?.auditLogs ?? []).length > 0 && (
                <div className="space-y-2">
                  <h3 className="font-semibold text-navy-700 text-sm">Security Audit Trail (Latest 30)</h3>
                  <div className="max-h-64 overflow-y-auto border rounded-xl">
                    <table className="w-full text-xs">
                      <thead className="bg-gray-100 sticky top-0">
                        <tr>
                          <th className="px-3 py-2 text-left">Time</th>
                          <th className="px-3 py-2 text-left">User</th>
                          <th className="px-3 py-2 text-left">Action</th>
                          <th className="px-3 py-2 text-left">Entity</th>
                          <th className="px-3 py-2 text-left">IP</th>
                        </tr>
                      </thead>
                      <tbody>
                        {data.auditLogs.map((l: any) => (
                          <tr key={l.id} className="border-t">
                            <td className="px-3 py-1.5">{new Date(l.createdAt).toLocaleString("en-IN")}</td>
                            <td className="px-3 py-1.5">{l.user?.name ?? "System"}</td>
                            <td className="px-3 py-1.5 font-mono">{l.action}</td>
                            <td className="px-3 py-1.5">{l.entity ?? "—"}</td>
                            <td className="px-3 py-1.5 font-mono">{l.ipAddress ?? "—"}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === "backup" && (
            <div className="space-y-4">
              <h2 className="font-semibold text-navy-700">Database Export &amp; Backup</h2>
              <p className="text-sm text-muted-foreground">
                Download a complete JSON snapshot of all rooms, reservations, guests, GST invoices, payments, and inventory.
              </p>
              <button
                type="button"
                onClick={handleDownloadBackup}
                className="bg-navy-700 hover:bg-navy-800 text-white text-sm px-5 py-2.5 rounded-lg inline-flex items-center gap-2"
              >
                <Download size={15} /> Download Full Database Backup (.json)
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function SettingsPage() {
  return (
    <Suspense fallback={<div className="py-12 text-center text-muted-foreground">Loading settings…</div>}>
      <SettingsContent />
    </Suspense>
  );
}
