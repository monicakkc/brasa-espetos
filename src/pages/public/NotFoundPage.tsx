import { Link } from "react-router-dom";
import { ArrowLeft, Flame, Home } from "lucide-react";
import { buttonClasses } from "@/components/ui/Button";

export function NotFoundPage() {
  return (
    <div className="mx-auto grid w-full max-w-3xl place-items-center px-4 py-24 sm:px-6">
      <div className="text-center">
        <div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-carvao-950 text-brasa-500">
          <Flame className="h-8 w-8" />
        </div>
        <p className="mt-6 font-display text-7xl font-extrabold tracking-tight text-carvao-950">
          404
        </p>
        <h1 className="mt-2 font-display text-2xl font-bold text-carvao-950">
          Essa página saiu do espeto
        </h1>
        <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-carvao-500">
          O link que você tentou acessar não existe ou foi movido. Volte ao cardápio e
          escolha seu próximo espetinho.
        </p>
        <div className="mt-7 flex justify-center gap-2">
          <Link to="/" className={buttonClasses()}>
            <Home className="h-4 w-4" />
            Ir para o cardápio
          </Link>
          <button
            type="button"
            onClick={() => window.history.back()}
            className={buttonClasses({ variant: "outline" })}
          >
            <ArrowLeft className="h-4 w-4" />
            Voltar
          </button>
        </div>
      </div>
    </div>
  );
}
