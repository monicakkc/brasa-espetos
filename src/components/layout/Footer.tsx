import { Link } from "react-router-dom";
import { Clock, Instagram, MapPin, MessageCircle } from "lucide-react";
import { Logo } from "@/components/ui/Logo";
import { RESTAURANT } from "@/data/menu";
import { useCatalog } from "@/contexts/CatalogContext";

export function Footer() {
  const { restaurantSettings } = useCatalog();
  return (
    <footer className="border-t border-mel-500/25 bg-carvao-950 text-creme">
      <div className="mx-auto grid w-full max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-2 lg:grid-cols-4 lg:px-8">
        <div className="lg:col-span-2">
          <Logo variant="light" />
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-creme/55">
            Espetinhos de churrasco na brasa, combos para dividir e delivery direto do
            carvão para a sua casa. Brasa acesa de terça a domingo.
          </p>
          <div className="mt-5 flex items-center gap-3">
            <a
              href={`https://wa.me/${RESTAURANT.whatsapp}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-xl border border-white/10 px-3.5 py-2 text-xs font-semibold text-creme/75 transition hover:border-white/20 hover:bg-white/5 hover:text-creme"
            >
              <MessageCircle className="h-4 w-4 text-success-300" />
              WhatsApp
            </a>
            <a
              href="https://instagram.com"
              target="_blank"
              rel="noreferrer"
              aria-label="Instagram"
              className="grid h-9 w-9 place-items-center rounded-xl border border-white/10 text-creme/70 transition hover:bg-white/5 hover:text-creme"
            >
              <Instagram className="h-4 w-4" />
            </a>
          </div>
        </div>

        <div>
          <h3 className="text-xs font-bold uppercase tracking-[0.18em] text-creme/55">
            Navegue
          </h3>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li>
              <Link to="/" className="text-creme/65 transition hover:text-creme">
                Cardápio
              </Link>
            </li>
            <li>
              <Link to="/cadastro" className="text-creme/65 transition hover:text-creme">
                Criar conta
              </Link>
            </li>
            <li>
              <Link to="/login" className="text-creme/65 transition hover:text-creme">
                Entrar
              </Link>
            </li>
            <li>
              <Link to="/minha-conta" className="text-creme/65 transition hover:text-creme">
                Meus pedidos
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-xs font-bold uppercase tracking-[0.18em] text-creme/55">
            Contato
          </h3>
          <ul className="mt-4 space-y-3 text-sm text-creme/65">
            <li className="flex items-start gap-2.5">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-mel-400" />
              <span>{RESTAURANT.endereco}</span>
            </li>
            <li className="flex items-start gap-2.5">
              <Clock className="mt-0.5 h-4 w-4 shrink-0 text-mel-400" />
              <span>{restaurantSettings.horario}</span>
            </li>
            <li className="flex items-start gap-2.5">
              <MessageCircle className="mt-0.5 h-4 w-4 shrink-0 text-mel-400" />
              <a
                href={`https://wa.me/${RESTAURANT.whatsapp}`}
                target="_blank"
                rel="noreferrer"
                className="hover:text-creme"
              >
                (11) 99999-0000
              </a>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="mx-auto flex w-full max-w-7xl flex-col items-center justify-between gap-2 px-4 py-5 text-[11px] text-creme/55 sm:flex-row sm:px-6 lg:px-8">
          <p>© {new Date().getFullYear()} {RESTAURANT.nome}. Todos os direitos reservados.</p>
          <p>Feito com fogo, carvão e código.</p>
        </div>
      </div>
    </footer>
  );
}
