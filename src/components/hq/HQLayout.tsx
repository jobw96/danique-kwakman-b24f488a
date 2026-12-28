import { useQueryClient } from "@tanstack/react-query";
import { Outlet, useNavigate } from "@tanstack/react-router";
import {
  CalendarDays,
  CalendarRange,
  ClipboardList,
  ListChecks,
  Wallet,
  ChartNoAxesColumn,
  Instagram,
  Clock,
  BookOpen,
  UserPlus,
  Users,
  Settings,
  LogOut,
  ShieldCheck,
  ArrowUpRight,
} from "lucide-react";
import { Link, useLocation } from "@/lib/router-compat";
import { supabase } from "@/integrations/supabase/client";
import { useState } from "react";
export function HQLayout() {
  const location = useLocation();
  const cache = useQueryClient();
  const navigate = useNavigate();
  const [error, setError] = useState("");
  async function logout() {
    await cache.cancelQueries();
    cache.clear();
    const result = await supabase.auth.signOut();
    if (result.error) {
      setError("Uitloggen lukte niet. Probeer opnieuw.");
      return;
    }
    await navigate({ to: "/auth", replace: true });
  }
  return (
    <div className="hq min-h-screen bg-background text-foreground lg:grid lg:grid-cols-[240px_minmax(0,1fr)]">
      <aside className="border-b lg:border-b-0 lg:border-r border-border bg-card p-5 lg:min-h-screen">
        <Link to="/admin" className="flex items-center gap-3 mb-7">
          <span className="font-serif text-4xl text-olive">DK</span>
          <span>
            <span className="block font-serif text-xl">Danique HQ</span>
            <span className="text-xs">Jouw praktijk, op één plek</span>
          </span>
        </Link>
        <nav
          aria-label="Danique HQ"
          className="flex flex-wrap gap-2 lg:flex-col"
        >
          {[
            { to: "/admin", label: "Vandaag", icon: CalendarDays },
            {
              to: "/admin/weekplanning",
              label: "Weekplanning",
              icon: CalendarRange,
            },
            {
              to: "/admin/weekoverzicht",
              label: "Weekoverzicht",
              icon: ClipboardList,
            },
            { to: "/admin/klanten", label: "Klanten", icon: Users },
            { to: "/admin/taken", label: "Taken", icon: ListChecks },
            { to: "/admin/leads", label: "Leads", icon: UserPlus },
            { to: "/admin/financien", label: "Financiën", icon: Wallet },
            { to: "/admin/inzichten", label: "Inzichten", icon: ChartNoAxesColumn },
            { to: "/admin/instagram", label: "Instagram", icon: Instagram },
            { to: "/admin/werkdagen", label: "Werkdagen", icon: Clock },
            { to: "/admin/kennisbank", label: "Kennisbank", icon: BookOpen },
            {
              to: "/admin/instellingen",
              label: "Instellingen",
              icon: Settings,
            },
          ].map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className={`flex items-center gap-3 rounded-md px-3 py-2.5 text-sm border ${location.pathname === item.to || (item.to !== "/admin" && location.pathname.startsWith(`${item.to}/`)) ? "border-primary" : "border-transparent"}`}
            >
              <item.icon size={17} />
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="mt-6 lg:mt-12 space-y-4">
          <p className="text-xs flex gap-2 items-center">
            <ShieldCheck size={15} />
            Afgeschermd · alleen voor jou
          </p>
          <button onClick={logout} className="flex items-center gap-2 text-sm">
            <LogOut size={16} />
            Uitloggen
          </button>
          {error && <p role="alert">{error}</p>}
          <Link to="/" className="flex gap-2 items-center text-xs">
            Naar je website <ArrowUpRight size={14} />
          </Link>
        </div>
      </aside>
      <main className="min-w-0 p-5 sm:p-8 lg:p-12 max-w-7xl w-full mx-auto">
        <Outlet />
      </main>
    </div>
  );
}
