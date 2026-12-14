import { Link } from "react-router-dom";
import type { ReactNode } from "react";
import { ArrowLeft, Flame, ShieldCheck } from "lucide-react";
import { Logo } from "@/components/ui/Logo";

interface AuthLayoutProps {
  children: ReactNode;
  title: string;
  subtitle: string;
  alternate?: ReactNode;
  wide?: boolean;
}

export function AuthLayout({ children, title, subtitle, alternate, wide }: AuthLayoutProps) {
  return (
    <div className="grid min-h-screen bg-creme lg:grid-cols-[1.05fr_1fr]">
      <aside className="relative hidden overflow-hidden bg-carvao-950 lg:flex lg:flex-col lg:justify-between">
        <img
          src="https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=1400&q=80"
          alt=""
          className="absolute inset-0 h-full w-full object-cover opacity-35"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-carvao-950/75 via-brasa-950/45 to-carvao-950" />
        <div className="relative z-10 p-10 xl:p-12">
          <Logo variant="light" />
        </div>

        <div className="relative z-10 p-10 xl:p-12">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-creme/70 backdrop-blur">
            <Flame className="h-3.5 w-3.5 text-mel-400" />
            Delivery na brasa
          </div>
          <h2 className="mt-5 max-w-md font-display text-4xl font-extrabold leading-[1.08] tracking-tight text-creme xl:text-5xl">
            O ponto certo entre o carvão e a sua porta.
          </h2>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-creme/55">
            Peça seus espetinhos favoritos, acompanhe o preparo e receba tudo quentinho.
            Simples assim.
          </p>

          <div className="mt-10 flex items-center gap-4 rounded-2xl border border-white/10 bg-white/[0.04] p-4 backdrop-blur-sm">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-success-400/10 text-success-300">
              <ShieldCheck className="h-5 w-5" />
            </span>
            <div>
              <p className="text-sm font-semibold text-creme">Seus dados protegidos</p>
              <p className="mt-0.5 text-xs leading-relaxed text-creme/60">
                Autenticação segura e endereço usado apenas para a entrega.
              </p>
            </div>
          </div>
        </div>
      </aside>

      <main className="flex min-h-screen flex-col">
        <div className="flex items-center justify-between px-5 py-5 sm:px-8">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 rounded-lg text-sm font-medium text-carvao-500 transition hover:text-carvao-900"
          >
            <ArrowLeft className="h-4 w-4" />
            Voltar ao cardápio
          </Link>
          <div className="lg:hidden">
            <Logo size="sm" />
          </div>
        </div>

        <div className="flex flex-1 items-start justify-center px-5 pb-12 pt-4 sm:px-8 sm:pt-8">
          <div className={wide ? "w-full max-w-2xl" : "w-full max-w-md"}>
            <div className="animate-fade-up">
              <h1 className="font-display text-3xl font-extrabold tracking-tight text-carvao-950 sm:text-[34px]">
                {title}
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-carvao-500">{subtitle}</p>
              <div className="mt-8">{children}</div>
              {alternate ? <div className="mt-8">{alternate}</div> : null}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
