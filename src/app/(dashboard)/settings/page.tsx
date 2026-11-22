// Settings page
import { Metadata } from "next";

export const metadata: Metadata = { title: "Settings" };

const TABS = [
  { id: "hotel", label: "Hotel Profile" },
  { id: "rooms", label: "Room Types & Tariffs" },
  { id: "tax", label: "Tax & GST" },
  { id: "invoice", label: "Invoice" },
  { id: "users", label: "Staff Accounts" },
  { id: "security", label: "Security" },
  { id: "backup", label: "Backup" },
];

export default function SettingsPage() {
  return (
    <div className="space-y-5 animate-fade-in">
      <div>
        <h1 className="font-serif text-2xl text-navy-700">Settings</h1>
        <p className="text-muted-foreground text-sm">
          Hotel configuration, tariffs, taxes and staff access
        </p>
      </div>

      <div className="flex gap-6">
        {/* Sidebar tabs */}
        <nav className="w-48 shrink-0">
          <ul className="space-y-1">
            {TABS.map((t) => (
              <li key={t.id}>
                <button className="w-full text-left px-3 py-2 text-sm rounded-lg hover:bg-navy-50 hover:text-navy-700 transition-colors">
                  {t.label}
                </button>
              </li>
            ))}
          </ul>
        </nav>

        {/* Settings panel – Hotel Profile (default) */}
        <div className="flex-1 bg-white rounded-2xl border shadow-sm p-6">
          <h2 className="font-semibold text-navy-700 mb-5">Hotel Profile</h2>
          <form className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {[
              { label: "Hotel Name", value: "The Royal Heritage", key: "name" },
              { label: "Tagline", value: "Luxury Stays, Royal Experiences", key: "tagline" },
              { label: "GSTIN", value: "21GREPP9662L1Z6", key: "gstin" },
              { label: "Phone", value: "+91 78540 23335", key: "phone" },
              { label: "Email", value: "stayroyalheritage@gmail.com", key: "email" },
              { label: "State", value: "Odisha", key: "state" },
            ].map((f) => (
              <div key={f.key}>
                <label className="block text-xs font-medium text-muted-foreground mb-1">
                  {f.label}
                </label>
                <input
                  type="text"
                  defaultValue={f.value}
                  className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-navy-500"
                />
              </div>
            ))}
            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-muted-foreground mb-1">
                Address
              </label>
              <textarea
                rows={3}
                defaultValue="Plot No. 516/1749/3/10/3486, Near Royal Enfield Showroom, KIIT Road, Patia, Bhubaneswar – 751024, Odisha, India"
                className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-navy-500"
              />
            </div>
            <div className="md:col-span-2 flex justify-end">
              <button
                type="submit"
                className="bg-navy-700 hover:bg-navy-800 text-white text-sm px-6 py-2.5 rounded-lg transition-colors"
              >
                Save Changes
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
