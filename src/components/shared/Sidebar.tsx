"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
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
  X,
} from "lucide-react";
import Image from "next/image";
import { cn } from "@/lib/utils/cn";
import { useUIStore } from "@/store";
import type { Role } from "@/lib/auth/session";

type NavItem = {
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
  roles: Role[];
};

const NAV_ITEMS: NavItem[] = [
  { href: "/dashboard",    label: "Dashboard",    icon: LayoutDashboard, roles: ["ADMIN", "MANAGER", "FRONT_DESK", "HOUSEKEEPING", "ACCOUNTANT"] },
  { href: "/rooms",        label: "Rooms",        icon: BedDouble,       roles: ["ADMIN", "MANAGER", "FRONT_DESK", "HOUSEKEEPING"] },
  { href: "/reservations", label: "Reservations", icon: CalendarDays,    roles: ["ADMIN", "MANAGER", "FRONT_DESK"] },
  { href: "/guests",       label: "Guests",       icon: Users,           roles: ["ADMIN", "MANAGER", "FRONT_DESK", "ACCOUNTANT"] },
  { href: "/billing",      label: "Billing",      icon: Receipt,         roles: ["ADMIN", "MANAGER", "FRONT_DESK", "ACCOUNTANT"] },
  { href: "/housekeeping", label: "Housekeeping", icon: Sparkles,        roles: ["ADMIN", "MANAGER", "FRONT_DESK", "HOUSEKEEPING"] },
  { href: "/inventory",    label: "Inventory",    icon: Package,         roles: ["ADMIN", "MANAGER", "FRONT_DESK", "ACCOUNTANT"] },
  { href: "/reports",      label: "Reports",      icon: BarChart3,       roles: ["ADMIN", "MANAGER", "ACCOUNTANT"] },
  { href: "/settings",     label: "Settings",     icon: Settings,        roles: ["ADMIN", "MANAGER", "FRONT_DESK", "HOUSEKEEPING", "ACCOUNTANT"] },
];

interface SidebarProps {
  user: { name: string; role: string };
}

export default function Sidebar({ user }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { sidebarOpen, setSidebarOpen } = useUIStore();

  const visibleItems = NAV_ITEMS.filter((item) =>
    item.roles.includes(user.role as Role)
  );

  const handleLogout = async () => {
    await fetch("/api/auth/logout", {
      method: "POST",
      headers: { Accept: "application/json" },
    });
    router.replace("/login");
    router.refresh();
  };

  const navContent = (
    <>
      {/* Logo */}
      <div className="flex flex-col items-center py-6 px-4 border-b border-navy-600 relative">
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="md:hidden absolute right-3 top-3 text-gold-300 hover:text-white p-1"
          aria-label="Close menu"
        >
          <X size={18} />
        </button>
        <Image
          src="/logos/logo-dark.jpg"
          alt="Royal Heritage"
          width={56}
          height={56}
          className="rounded-xl border border-gold-500/40 object-cover"
        />
        <span className="font-serif text-sm text-gold-300 mt-2 text-center leading-tight">
          The Royal Heritage
        </span>
        <span className="text-gold-600 text-[10px] uppercase tracking-widest">HMS</span>
      </div>

      {/* Nav */}
      <nav className="flex-1 py-4 px-3 overflow-y-auto">
        <ul className="space-y-0.5">
          {visibleItems.map(({ href, label, icon: Icon }) => {
            const active = pathname === href || pathname.startsWith(href + "/");
            return (
              <li key={href}>
                <Link
                  href={href}
                  onClick={() => setSidebarOpen(false)}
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
            <p className="text-gold-500 text-[10px] uppercase">{user.role.replace("_", " ")}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="sidebar-link w-full text-red-400 hover:text-red-300 hover:bg-red-900/20"
        >
          <LogOut size={15} />
          Sign Out
        </button>
      </div>
    </>
  );

  return (
    <>
      <aside className="sidebar hidden md:flex">{navContent}</aside>

      {/* Mobile drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="sidebar relative z-10 flex w-64">{navContent}</aside>
        </div>
      )}
    </>
  );
}
