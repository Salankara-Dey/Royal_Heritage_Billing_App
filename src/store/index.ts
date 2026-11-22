// Global Zustand store for Royal Heritage HMS
// Lightweight client-side state: auth user, active filters, UI state

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { SessionUser } from "@/lib/auth/session";
import type { RoomStatus } from "@/types";

// ─── Auth store ───────────────────────────────────────────────────────────────
interface AuthState {
  user:    SessionUser | null;
  setUser: (user: SessionUser | null) => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user:    null,
      setUser: (user) => set({ user }),
    }),
    { name: "rh-auth" }
  )
);

// ─── Room filter store ────────────────────────────────────────────────────────
interface RoomFilterState {
  statusFilter:   RoomStatus | "ALL";
  floorFilter:    "ALL" | "1" | "2" | "3";
  typeFilter:     string;
  setStatusFilter: (s: RoomStatus | "ALL") => void;
  setFloorFilter:  (f: "ALL" | "1" | "2" | "3") => void;
  setTypeFilter:   (t: string) => void;
  resetFilters:    () => void;
}

export const useRoomFilterStore = create<RoomFilterState>()((set) => ({
  statusFilter:    "ALL",
  floorFilter:     "ALL",
  typeFilter:      "ALL",
  setStatusFilter: (s) => set({ statusFilter: s }),
  setFloorFilter:  (f) => set({ floorFilter: f }),
  setTypeFilter:   (t) => set({ typeFilter: t }),
  resetFilters:    ()  => set({ statusFilter: "ALL", floorFilter: "ALL", typeFilter: "ALL" }),
}));

// ─── UI store (sidebar collapse, toast queue) ─────────────────────────────────
interface UIState {
  sidebarOpen: boolean;
  toggleSidebar: () => void;
  setSidebarOpen: (v: boolean) => void;
}

export const useUIStore = create<UIState>()(
  persist(
    (set) => ({
      sidebarOpen:    true,
      toggleSidebar:  () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),
      setSidebarOpen: (v) => set({ sidebarOpen: v }),
    }),
    { name: "rh-ui" }
  )
);

// ─── Dashboard KPI cache ──────────────────────────────────────────────────────
interface DashboardState {
  lastFetched: number | null;
  kpis: Record<string, number>;
  setKpis: (kpis: Record<string, number>) => void;
}

export const useDashboardStore = create<DashboardState>()((set) => ({
  lastFetched: null,
  kpis: {},
  setKpis: (kpis) => set({ kpis, lastFetched: Date.now() }),
}));
