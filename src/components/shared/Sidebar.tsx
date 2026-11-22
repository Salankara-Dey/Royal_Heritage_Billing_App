"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  BedDouble,
  CalendarDays,
  Users,
  Receipt,
  Sparkles,
  Package,
  BarChart3,
  Settings,
  LogOut,
} from "lucide-react";
import Image from "next/image";
import { cn } from "@/lib/utils/cn";

const NAV_ITEMS = [
  { href: "/dashboard",      label: "Dashboard",    icon: LayoutDashboard },
  { href: "/rooms",          label: "Rooms",        icon: BedDouble },
  { href: "/reservations",   label: "Reservations", icon: CalendarDays },
  { href: "/guests",         label: "Guests",       icon: Users },
  { href: "/billing",        label: "Billing",      icon: Receipt },
  { href: "/housekeeping",   label: "Housekeeping", icon: Sparkles },
  { href: "/inventory",      label: "Inventory",    icon: Package },
  { href: "/reports",        label: "Reports",      icon: BarChart3 },
  { href: "/settings",       label: "Settings",     icon: Settings },
];

interface SidebarProps {
  user: { name: string; role: string };
}

export default function Sidebar({ user }: SidebarProps) {
  const pathname = usePathname();

  return (
    <aside className="sidebar hidden md:flex">
      {/* Logo */}
      <div className="flex flex-col items-center py-6 px-4 border-b border-navy-600">
        <Image
          src="/logos/logo-gold-black.png"
          alt="Royal Heritage"
          width={52}
          height={52}
        />
        <span className="font-serif text-sm text-gold-300 mt-2 text-center leading-tight">
          The Royal Heritage
        </span>
        <span className="text-gold-600 text-[10px] uppercase tracking-widest">HMS</span>
      </div>

      {/* Nav */}
      <nav className="flex-1 py-4 px-3 overflow-y-auto">
        <ul className="space-y-0.5">
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const active = pathname === href || pathname.startsWith(href + "/");
            return (
              <li key={href}>
                <Link
                  href={href}
                  className={cn("sidebar-link", active && "active")}
                >
                  <Icon size={16} />
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* User + Logout */}
      <div className="p-4 border-t border-navy-600">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-8 h-8 rounded-full bg-gold-500 flex items-center justify-center text-white text-xs font-bold uppercase">
            {user.name.charAt(0)}
          </div>
          <div className="min-w-0">
            <p className="text-sm text-gold-100 font-medium truncate">{user.name}</p>
            <p className="text-gold-500 text-[10px] uppercase">{user.role}</p>
          </div>
        </div>
        <form action="/api/auth/logout" method="POST">
          <button
            type="submit"
            className="sidebar-link w-full text-red-400 hover:text-red-300 hover:bg-red-900/20"
          >
            <LogOut size={15} />
            Sign Out
          </button>
        </form>
      </div>
    </aside>
  );
}
