// Rooms management page
import { Metadata } from "next";
import Link from "next/link";
import RoomsGrid from "@/components/rooms/RoomsGrid";
import RoomFilters from "@/components/rooms/RoomFilters";

export const metadata: Metadata = { title: "Rooms" };

export default function RoomsPage() {
  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-serif text-2xl text-navy-700">Rooms</h1>
          <p className="text-muted-foreground text-sm">
            15 rooms across 3 floors
          </p>
        </div>
        <div className="flex gap-2">
          <Link
            href="/rooms/block"
            className="btn-secondary text-sm px-4 py-2 rounded-lg border border-navy-300 text-navy-700 hover:bg-navy-50 transition-colors"
          >
            Block Room
          </Link>
        </div>
      </div>

      <RoomFilters />
      <RoomsGrid />
    </div>
  );
}
