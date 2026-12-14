import { useMemo, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  ChevronDown,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  ShoppingBag,
  UserRound,
  X,
} from "lucide-react";
import { Logo } from "@/components/ui/Logo";
import { Button } from "@/components/ui/Button";
import { useAuth } from "@/contexts/AuthContext";
import { useCart } from "@/contexts/CartContext";
import { initials } from "@/lib/utils";
import { cn } from "@/lib/utils";

const navLinks = [
  { to: "/", label: "Cardápio" },
  { to: "/#como-funciona", label: "Como funciona" },
  { to: "/#delivery", label: "Delivery" },
];

export function PublicHeader() {
  const { user, isAdmin, signOut } = useAuth();
  const { count, openCart } = useCart();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [userOpen, setUserOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const firstName = useMemo(() => user?.nome.split(" ")[0] ?? "", [user]);

  const handleLogout = async () => {
    await signOut();
    setUserOpen(false);
    setMobileOpen(false);
    navigate("/");
  };

  return (
    <header className="sticky top-0 z-40 border-b border-mel-500/20 bg-carvao-950/95 text-creme backdrop-blur-xl">
      <div className="mx-auto flex h-[72px] w-full max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Logo variant="light" />

        <nav className="hidden items-center gap-1 md:flex" aria-label="Navegação principal">
          {navLinks.map((link) =>
            link.to.startsWith("/#") ? (
              <a
                key={link.to}
                href={link.to}
                className="rounded-lg px-3 py-2 text-sm font-medium text-creme/65 transition hover:bg-white/5 hover:text-creme"
              >
                {link.label}
              </a>
            ) : (
              <NavLink
                key={link.to}
                to={link.to}
                end
                className={({ isActive }) =>
                  cn(
                    "rounded-lg px-3 py-2 text-sm font-medium transition",
                    isActive
                      ? "bg-white/10 text-creme"
                      : "text-creme/65 hover:bg-white/5 hover:text-creme",
                  )
                }
              >
                {link.label}
              </NavLink>
            ),
          )}
        </nav>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={openCart}
            aria-label={`Abrir carrinho com ${count} ${count === 1 ? "item" : "itens"}`}
            className="relative grid h-10 w-10 place-items-center rounded-xl border border-white/10 text-creme/80 transition hover:border-white/20 hover:bg-white/5 hover:text-creme"
          >
            <ShoppingBag className="h-[19px] w-[19px]" strokeWidth={1.9} />
            {count > 0 ? (
              <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-mel-400 px-1 text-[11px] font-bold text-carvao-950 ring-2 ring-carvao-950">
                {count > 9 ? "9+" : count}
              </span>
            ) : null}
          </button>

          {user ? (
            <div className="relative hidden sm:block">
              <button
                type="button"
                onClick={() => setUserOpen((open) => !open)}
                aria-expanded={userOpen}
                aria-haspopup="menu"
                className="flex items-center gap-2 rounded-xl border border-white/10 py-1.5 pl-1.5 pr-2.5 text-sm font-medium text-creme/85 transition hover:border-white/20 hover:bg-white/5"
              >
                <span className="grid h-7 w-7 place-items-center rounded-lg bg-brasa-500/20 text-[11px] font-bold text-brasa-300">
                  {initials(user.nome)}
                </span>
                <span className="max-w-24 truncate">{firstName}</span>
                <ChevronDown className="h-3.5 w-3.5 text-creme/40" />
              </button>

              {userOpen ? (
                <>
                  <button
                    type="button"
                    className="fixed inset-0 z-40 cursor-default"
                    aria-label="Fechar menu do usuário"
                    onClick={() => setUserOpen(false)}
                  />
                  <div
                    role="menu"
                    className="absolute right-0 z-50 mt-2 w-56 overflow-hidden rounded-xl border border-carvao-200 bg-white p-1.5 text-carvao-800 shadow-float animate-fade-in"
                  >
                    <div className="border-b border-carvao-100 px-3 py-2.5">
                      <p className="truncate text-sm font-semibold text-carvao-950">{user.nome}</p>
                      <p className="truncate text-xs text-carvao-500">{user.email}</p>
                    </div>
                    <Link
                      to="/minha-conta"
                      onClick={() => setUserOpen(false)}
                      className="mt-1 flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium hover:bg-carvao-50"
                    >
                      <UserRound className="h-4 w-4 text-carvao-400" />
                      Minha conta
                    </Link>
                    {isAdmin ? (
                      <Link
                        to="/admin"
                        onClick={() => setUserOpen(false)}
                        className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium hover:bg-carvao-50"
                      >
                        <LayoutDashboard className="h-4 w-4 text-carvao-400" />
                        Painel administrativo
                      </Link>
                    ) : null}
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-vinho-600 hover:bg-vinho-50"
                    >
                      <LogOut className="h-4 w-4" />
                      Sair
                    </button>
                  </div>
                </>
              ) : null}
            </div>
          ) : (
            <div className="hidden items-center gap-2 sm:flex">
              <Link
                to="/login"
                className="rounded-lg px-3 py-2 text-sm font-semibold text-creme/75 transition hover:text-creme"
              >
                Entrar
              </Link>
              <Button size="sm" onClick={() => navigate("/cadastro")}>
                Criar conta
              </Button>
            </div>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((open) => !open)}
            aria-label={mobileOpen ? "Fechar menu" : "Abrir menu"}
            aria-expanded={mobileOpen}
            className="grid h-10 w-10 place-items-center rounded-xl border border-white/10 text-creme/80 transition hover:bg-white/5 md:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen ? (
        <div className="border-t border-white/10 bg-carvao-950 px-4 pb-5 pt-2 md:hidden animate-fade-in">
          <nav className="flex flex-col" aria-label="Navegação mobile">
            {navLinks.map((link) =>
              link.to.startsWith("/#") ? (
                <a
                  key={link.to}
                  href={link.to}
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg px-3 py-3 text-sm font-medium text-creme/75 hover:bg-white/5"
                >
                  {link.label}
                </a>
              ) : (
                <Link
                  key={link.to}
                  to={link.to}
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    "rounded-lg px-3 py-3 text-sm font-medium hover:bg-white/5",
                    location.pathname === link.to ? "bg-white/10 text-creme" : "text-creme/75",
                  )}
                >
                  {link.label}
                </Link>
              ),
            )}
          </nav>

          <div className="mt-3 border-t border-white/10 pt-4">
            {user ? (
              <div className="space-y-1">
                <Link
                  to="/minha-conta"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-2.5 rounded-lg px-3 py-3 text-sm font-medium text-creme/80 hover:bg-white/5"
                >
                  <UserRound className="h-4 w-4" />
                  Minha conta
                </Link>
                {isAdmin ? (
                  <Link
                    to="/admin"
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center gap-2.5 rounded-lg px-3 py-3 text-sm font-medium text-creme/80 hover:bg-white/5"
                  >
                    <LayoutDashboard className="h-4 w-4" />
                    Painel administrativo
                  </Link>
                ) : null}
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-3 text-sm font-medium text-vinho-300 hover:bg-white/5"
                >
                  <LogOut className="h-4 w-4" />
                  Sair
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Button variant="outline" size="sm" onClick={() => navigate("/login")}>
                  <LogIn className="h-4 w-4" />
                  Entrar
                </Button>
                <Button size="sm" onClick={() => navigate("/cadastro")}>
                  Criar conta
                </Button>
              </div>
            )}
          </div>
        </div>
      ) : null}
    </header>
  );
}
