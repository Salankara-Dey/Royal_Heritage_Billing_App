"use client";

import { Bell, Menu, Search } from "lucide-react";

interface TopBarProps {
  user: { name: string; role: string };
}

export default function TopBar({ user }: TopBarProps) {
  return (
    <header className="h-14 bg-white border-b flex items-center justify-between px-4 md:px-6 shrink-0 shadow-sm">
      {/* Left: hamburger (mobile) + search */}
      <div className="flex items-center gap-3">
        <button className="md:hidden p-1 rounded-lg hover:bg-gray-100">
          <Menu size={20} />
        </button>
        <div className="relative hidden md:block">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            placeholder="Quick search…"
            className="pl-9 pr-4 py-1.5 border rounded-lg text-sm w-64 focus:outline-none focus:ring-2 focus:ring-navy-500"
          />
        </div>
      </div>

      {/* Right: notifications + user */}
      <div className="flex items-center gap-3">
        <button className="relative p-1.5 rounded-lg hover:bg-gray-100">
          <Bell size={18} />
          {/* Notification dot */}
          <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full" />
        </button>
        <div className="flex items-center gap-2 pl-3 border-l">
          <div className="w-7 h-7 rounded-full bg-navy-700 flex items-center justify-center text-white text-xs font-bold uppercase">
            {user.name.charAt(0)}
          </div>
          <div className="hidden md:block text-xs">
            <p className="font-medium text-navy-700">{user.name}</p>
            <p className="text-muted-foreground capitalize">{user.role.toLowerCase().replace("_", " ")}</p>
          </div>
        </div>
      </div>
    </header>
  );
}
