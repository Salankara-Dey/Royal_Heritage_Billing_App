// Guests listing page
import { Metadata } from "next";
import { Search, UserPlus } from "lucide-react";

export const metadata: Metadata = { title: "Guests" };

export default function GuestsPage() {
  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-serif text-2xl text-navy-700">Guests</h1>
          <p className="text-muted-foreground text-sm">
            Guest register and history
          </p>
        </div>
        <a
          href="/guests/new"
          className="bg-navy-700 hover:bg-navy-800 text-white text-sm px-4 py-2 rounded-lg transition-colors flex items-center gap-2"
        >
          <UserPlus size={15} /> Register Guest
        </a>
      </div>

      {/* Search */}
      <div className="relative max-w-sm">
        <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <input
          type="text"
          placeholder="Search by name or mobile…"
          className="w-full pl-9 pr-4 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-navy-500"
        />
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border shadow-sm overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-navy-700 text-gold-100">
            <tr>
              {["Name", "Mobile", "Email", "ID Type", "Nationality", "Total Stays", "Last Stay", "Actions"].map(
                (h) => (
                  <th key={h} className="px-4 py-3 text-left font-medium text-xs uppercase tracking-wide">
                    {h}
                  </th>
                )
              )}
            </tr>
          </thead>
          <tbody>
            <tr>
              <td colSpan={8} className="px-4 py-12 text-center text-muted-foreground">
                No guests yet. Register your first guest to get started.
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
