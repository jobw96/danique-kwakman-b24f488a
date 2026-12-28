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
  Upload,
  LogOut,
  ShieldCheck,
  ArrowUpRight,
  LayoutGrid,
  FolderKanban,
  ChevronLeft,
  ChevronRight,
  Menu,
  X,
} from "lucide-react";
import { Link, useLocation } from "@/lib/router-compat";
import { supabase } from "@/integrations/supabase/client";
import { useEffect, useState } from "react";
import { QuickBar } from "./QuickBar";

const groups = [
  {
    label: "Plannen",
    items: [
      { to: "/admin", label: "Vandaag", icon: CalendarDays },
      { to: "/admin/weekplanning", label: "Weekplanning", icon: CalendarRange },
      { to: "/admin/weekoverzicht", label: "Weekoverzicht", icon: ClipboardList },
      { to: "/admin/jaaroverzicht", label: "Jaaroverzicht", icon: LayoutGrid },
      { to: "/admin/taken", label: "Taken", icon: ListChecks },
    ],
  },
  {
    label: "Klanten",
    items: [
      { to: "/admin/klanten", label: "Klanten", icon: Users },
      { to: "/admin/leads", label: "Leads", icon: UserPlus },
      { to: "/admin/inzichten", label: "Inzichten", icon: ChartNoAxesColumn },
    ],
  },
  {
    label: "Bedrijf",
    items: [
      { to: "/admin/financien", label: "Financiën", icon: Wallet },
      { to: "/admin/projecten", label: "Projecten", icon: FolderKanban },
      { to: "/admin/instagram", label: "Instagram", icon: Instagram },
      { to: "/admin/werkdagen", label: "Werkdagen", icon: Clock },
      { to: "/admin/kennisbank", label: "Kennisbank", icon: BookOpen },
    ],
  },
];
const settings = { to: "/admin/instellingen", label: "Instellingen", icon: Settings };
const importer = { to: "/admin/importeren", label: "Importeren", icon: Upload };
const STORE = "hq-menu-ingeklapt";

export function HQLayout() {
  const location = useLocation();
  const cache = useQueryClient();
  const navigate = useNavigate();
  const [error, setError] = useState("");
  const [collapsed, setCollapsed] = useState(false);
  const [open, setOpen] = useState(false);
  // Read after mount, so the server and the first client render agree.
  useEffect(() => {
    setCollapsed(window.localStorage.getItem(STORE) === "ja");
  }, []);
  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);
  const toggle = () => {
    window.localStorage.setItem(STORE, collapsed ? "nee" : "ja");
    setCollapsed(!collapsed);
  };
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
  const text = collapsed ? "lg:sr-only" : "";
  const item = (entry: (typeof groups)[number]["items"][number]) => {
    const active =
      location.pathname === entry.to ||
      (entry.to !== "/admin" && location.pathname.startsWith(`${entry.to}/`));
    return (
      <Link
        key={entry.to}
        to={entry.to}
        title={entry.label}
        aria-current={active ? "page" : undefined}
        className={`flex items-center gap-3 border-l-2 py-2 pl-3 pr-2 text-sm ${active ? "border-primary" : "border-transparent"}`}
      >
        <entry.icon size={17} className="shrink-0" />
        <span className={text}>{entry.label}</span>
      </Link>
    );
  };
  return (
    <div
      className={`hq hq-canvas min-h-screen bg-background text-foreground lg:grid ${collapsed ? "lg:grid-cols-[68px_minmax(0,1fr)]" : "lg:grid-cols-[236px_minmax(0,1fr)]"}`}
    >
      <aside className="border-b border-border bg-card lg:border-b-0 lg:border-r lg:min-h-screen">
        <div className="lg:sticky lg:top-0 lg:flex lg:max-h-screen lg:min-h-screen lg:flex-col lg:overflow-y-auto">
          <div className="flex items-center justify-between gap-2 px-4 py-4">
            <Link to="/admin" className="flex min-w-0 items-center gap-3">
              <span className="font-serif text-3xl text-olive">DK</span>
              <span className={`font-serif text-lg ${text}`}>Danique HQ</span>
            </Link>
            <button
              type="button"
              className="hidden rounded-md border border-border p-1.5 lg:block"
              aria-label={collapsed ? "Menu uitklappen" : "Menu inklappen"}
              aria-expanded={!collapsed}
              onClick={toggle}
            >
              {collapsed ? <ChevronRight size={15} /> : <ChevronLeft size={15} />}
            </button>
            <button
              type="button"
              className="flex items-center gap-2 rounded-md border border-border px-3 py-2 text-sm lg:hidden"
              aria-expanded={open}
              aria-controls="hq-menu"
              onClick={() => setOpen(!open)}
            >
              {open ? <X size={16} /> : <Menu size={16} />}
              Menu
            </button>
          </div>
          <div
            id="hq-menu"
            className={`${open ? "block" : "hidden"} px-2 pb-5 lg:flex lg:flex-1 lg:flex-col`}
          >
            <nav aria-label="Danique HQ" className="space-y-5">
              {groups.map((group) => (
                <div key={group.label} className="border-t border-border pt-4">
                  <p className={`hq-label mb-2 pl-3.5 ${text}`}>{group.label}</p>
                  {group.items.map(item)}
                </div>
              ))}
            </nav>
            <div className="mt-6 space-y-3 border-t border-border pt-4 lg:mt-auto">
              {item(settings)}
              {item(importer)}
              <button
                onClick={logout}
                title="Uitloggen"
                className="flex items-center gap-3 border-l-2 border-transparent py-2 pl-3 pr-2 text-sm"
              >
                <LogOut size={17} className="shrink-0" />
                <span className={text}>Uitloggen</span>
              </button>
              {error && <p role="alert">{error}</p>}
              <p className={`flex items-center gap-2 pl-3.5 text-xs ${text}`}>
                <ShieldCheck size={14} />
                Afgeschermd · alleen voor jou
              </p>
              <Link to="/" className={`flex items-center gap-2 pl-3.5 text-xs ${text}`}>
                Naar je website <ArrowUpRight size={14} />
              </Link>
            </div>
          </div>
        </div>
      </aside>
      <main className="mx-auto w-full min-w-0 max-w-7xl p-5 sm:p-8 lg:px-12 lg:py-10">
        <QuickBar />
        <Outlet />
      </main>
    </div>
  );
}
