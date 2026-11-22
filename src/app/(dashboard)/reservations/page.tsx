// Reservations listing page
import { Metadata } from "next";

export const metadata: Metadata = { title: "Reservations" };

export default function ReservationsPage() {
  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-serif text-2xl text-navy-700">Reservations</h1>
          <p className="text-muted-foreground text-sm">
            Manage bookings, check-ins and check-outs
          </p>
        </div>
        <a
          href="/reservations/new"
          className="bg-navy-700 hover:bg-navy-800 text-white text-sm px-4 py-2 rounded-lg transition-colors"
        >
          + New Reservation
        </a>
      </div>

      {/* Tabs: All | Today Arrivals | Today Departures | In-House */}
      <div className="flex gap-1 bg-muted p-1 rounded-lg w-fit">
        {["All", "Arrivals Today", "Departures Today", "In-House", "Pending"].map((tab) => (
          <button
            key={tab}
            className="px-4 py-1.5 text-sm rounded-md transition-colors hover:bg-white hover:shadow-sm"
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Placeholder table */}
      <div className="bg-white rounded-2xl border shadow-sm overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-navy-700 text-gold-100">
            <tr>
              {["Booking Ref", "Guest", "Room", "Check-in", "Check-out", "Nights", "Amount", "Status", "Actions"].map(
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
              <td colSpan={9} className="px-4 py-12 text-center text-muted-foreground">
                No reservations found. Data will appear here once connected to the database.
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
