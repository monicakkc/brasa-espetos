import { Link } from "react-router-dom";
import { ArrowLeft, Home, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { useAuth } from "@/contexts/AuthContext";

export function ForbiddenPage() {
  const { user } = useAuth();

  return (
    <div className="mx-auto grid w-full max-w-3xl place-items-center px-4 py-20 sm:px-6">
      <div className="w-full rounded-3xl border border-carvao-200 bg-white p-8 text-center shadow-sm sm:p-12">
        <div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-vinho-50 text-vinho-600">
          <ShieldAlert className="h-8 w-8" />
        </div>
        <p className="mt-6 text-[11px] font-bold uppercase tracking-[0.2em] text-carvao-400">
          Erro 403
        </p>
        <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-carvao-950">
          Acesso restrito
        </h1>
        <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-carvao-500">
          Esta área é exclusiva para administradores do restaurante. Sua conta
          {user ? ` (${user.email})` : ""} não tem permissão para acessar o painel.
        </p>
        <div className="mt-7 flex flex-col justify-center gap-2 sm:flex-row">
          <Button onClick={() => (window.location.href = "/")}>
            <Home className="h-4 w-4" />
            Voltar ao cardápio
          </Button>
          <Link
            to="/minha-conta"
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-carvao-200 px-5 text-sm font-semibold text-carvao-800 transition hover:bg-carvao-50"
          >
            <ArrowLeft className="h-4 w-4" />
            Minha conta
          </Link>
        </div>
      </div>
    </div>
  );
}
