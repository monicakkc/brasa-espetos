import { useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  BarChart3,
  ChevronRight,
  ClipboardList,
  ExternalLink,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageCircle,
  Settings,
  ShieldCheck,
  Sparkles,
  UtensilsCrossed,
  X,
} from "lucide-react";
import { Logo } from "@/components/ui/Logo";
import { useAuth } from "@/contexts/AuthContext";
import { cn, initials } from "@/lib/utils";

const navItems = [
  { to: "/admin", label: "Visão geral", icon: LayoutDashboard, end: true },
  { to: "/admin/pedidos", label: "Pedidos", icon: ClipboardList },
  { to: "/admin/produtos", label: "Cardápio", icon: UtensilsCrossed },
  { to: "/admin/relatorios", label: "Relatórios", icon: BarChart3 },
  { to: "/admin/whatsapp", label: "WhatsApp", icon: MessageCircle },
  { to: "/admin/configuracoes", label: "Configurações", icon: Settings },
];

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const { user, mode, signOut } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await signOut();
    onNavigate?.();
    navigate("/login");
  };

  return (
    <div className="flex h-full flex-col">
      <div className="px-5 pb-5 pt-6">
        <Logo variant="light" />
        <div className="mt-4 flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2">
          <ShieldCheck className="h-4 w-4 text-brasa-400" />
          <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-creme/60">
            Painel administrativo
          </span>
        </div>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3" aria-label="Menu administrativo">
        <p className="px-3 pb-2 pt-2 text-[10px] font-bold uppercase tracking-[0.18em] text-creme/55">
          Operação
        </p>
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={onNavigate}
            className={({ isActive }) =>
              cn(
                "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition",
                isActive
                  ? "bg-brasa-500/15 text-white shadow-[inset_0_0_0_1px_rgba(229,173,56,0.22)]"
                  : "text-creme/55 hover:bg-white/5 hover:text-creme",
              )
            }
          >
            {({ isActive }) => (
              <>
                <item.icon
                  className={cn(
                    "h-[18px] w-[18px]",
                    isActive ? "text-mel-400" : "text-creme/50 group-hover:text-creme/75",
                  )}
                  strokeWidth={1.9}
                />
                <span>{item.label}</span>
                {isActive ? (
                  <span className="ml-auto h-1.5 w-1.5 rounded-full bg-mel-400" />
                ) : null}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="mt-auto space-y-3 p-4">
        {mode === "demo" ? (
          <div className="rounded-xl border border-mel-400/20 bg-mel-400/10 px-3 py-2.5">
            <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-mel-300">
              <Sparkles className="h-3.5 w-3.5" />
              Modo demonstração
            </p>
            <p className="mt-1 text-[11px] leading-relaxed text-mel-100/60">
              Dados locais. Configure o Supabase para produção.
            </p>
          </div>
        ) : (
          <div className="rounded-xl border border-success-400/20 bg-success-400/10 px-3 py-2.5">
            <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-success-300">
              <ShieldCheck className="h-3.5 w-3.5" />
              Supabase conectado
            </p>
            <p className="mt-1 text-[11px] leading-relaxed text-success-200/60">
              Sessão e perfis sincronizados.
            </p>
          </div>
        )}

        <Link
          to="/"
          onClick={onNavigate}
          className="flex items-center justify-between rounded-lg px-3 py-2 text-xs font-medium text-creme/60 transition hover:bg-white/5 hover:text-creme"
        >
          Ver site público
          <ExternalLink className="h-3.5 w-3.5" />
        </Link>

        <div className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-white/[0.04] p-2.5">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-brasa-500/20 text-[11px] font-bold text-brasa-200">
            {initials(user?.nome ?? "AD")}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-creme">{user?.nome}</p>
            <p className="truncate text-[10px] text-creme/55">{user?.email}</p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            aria-label="Sair da conta"
            className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-creme/55 transition hover:bg-white/10 hover:text-vinho-300"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

export function AdminLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const { user } = useAuth();

  const current =
    navItems.find((item) =>
      item.end ? location.pathname === item.to : location.pathname.startsWith(item.to),
    ) ?? navItems[0];

  return (
    <div className="min-h-screen bg-creme">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col bg-carvao-950 lg:flex">
        <SidebarContent />
      </aside>

      {mobileOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Fechar menu"
            onClick={() => setMobileOpen(false)}
            className="absolute inset-0 bg-carvao-950/60 backdrop-blur-sm animate-fade-in"
          />
          <aside className="absolute inset-y-0 left-0 w-72 bg-carvao-950 shadow-float animate-slide-in">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Fechar menu"
              className="absolute right-3 top-4 grid h-9 w-9 place-items-center rounded-lg text-creme/50 hover:bg-white/10 hover:text-creme"
            >
              <X className="h-5 w-5" />
            </button>
            <SidebarContent onNavigate={() => setMobileOpen(false)} />
          </aside>
        </div>
      ) : null}

      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-carvao-200 bg-creme/90 px-4 backdrop-blur-lg sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Abrir menu"
            className="grid h-10 w-10 place-items-center rounded-xl border border-carvao-200 bg-white text-carvao-700 lg:hidden"
          >
            <Menu className="h-5 w-5" />
          </button>

          <div className="flex min-w-0 items-center gap-1.5 text-sm">
            <span className="hidden text-carvao-400 sm:inline">Painel</span>
            <ChevronRight className="hidden h-3.5 w-3.5 text-carvao-300 sm:inline" />
            <span className="truncate font-semibold text-carvao-900">{current.label}</span>
          </div>

          <div className="ml-auto flex items-center gap-2">
            <Link
              to="/"
              className="hidden items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold text-carvao-500 transition hover:bg-carvao-100 hover:text-carvao-900 sm:flex"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Ver site
            </Link>
            <div className="flex items-center gap-2 rounded-xl border border-carvao-200 bg-white py-1 pl-1 pr-3">
              <span className="grid h-8 w-8 place-items-center rounded-lg bg-carvao-950 text-[10px] font-bold text-brasa-300">
                {initials(user?.nome ?? "AD")}
              </span>
              <div className="hidden sm:block">
                <p className="max-w-32 truncate text-[11px] font-semibold leading-tight text-carvao-900">
                  {user?.nome}
                </p>
                <p className="text-[10px] leading-tight text-carvao-400">Administrador</p>
              </div>
            </div>
          </div>
        </header>

        <main className="px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
