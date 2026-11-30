import type { SessionLogoutReason } from "@/types/audit";

export const LOGOUT_REASON_META: Record<
  SessionLogoutReason,
  { label: string; badgeClass: string }
> = {
  manual: {
    label: "Cierre manual",
    badgeClass: "bg-slate-500/10 text-slate-700 dark:text-slate-300 ring-1 ring-slate-500/25",
  },
  tab_closed: {
    label: "Pestaña cerrada",
    badgeClass: "bg-sky-500/10 text-sky-700 dark:text-sky-300 ring-1 ring-sky-500/30",
  },
  inactivity_timeout: {
    label: "Inactividad (timeout)",
    badgeClass: "bg-amber-500/10 text-amber-700 dark:text-amber-300 ring-1 ring-amber-500/30",
  },
  superseded: {
    label: "Reemplazada",
    badgeClass: "bg-purple-500/10 text-purple-700 dark:text-purple-300 ring-1 ring-purple-500/30",
  },
  forced: {
    label: "Forzada",
    badgeClass: "bg-red-500/10 text-red-700 dark:text-red-300 ring-1 ring-red-500/30",
  },
};

export function formatSessionDuration(seconds: number): string {
  const safe = Math.max(0, Math.round(seconds));
  if (safe < 60) return "< 1 min";
  const totalMinutes = Math.floor(safe / 60);
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const mins = totalMinutes % 60;
  if (days > 0) {
    return hours > 0 ? `${days}d ${hours}h ${mins}m` : `${days}d ${mins}m`;
  }
  if (hours > 0) {
    return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
  }
  return `${mins} min`;
}

export function formatSessionDateTime(iso: string | null): { date: string; time: string } | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (isNaN(d.getTime())) return null;
  return {
    date: d.toLocaleDateString("es-CO", { day: "2-digit", month: "2-digit", year: "numeric" }),
    time: d.toLocaleTimeString("es-CO", { hour12: false }),
  };
}
