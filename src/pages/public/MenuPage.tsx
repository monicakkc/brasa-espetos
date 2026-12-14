import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  ArrowRight,
  BadgeCheck,
  Bike,
  ChefHat,
  Clock,
  CreditCard,
  Flame,
  Loader2,
  MapPin,
  Search,
  ShoppingBag,
  Sparkles,
  Star,
  Timer,
  UtensilsCrossed,
  X,
} from "lucide-react";
import type { Product, ProductCategory } from "@/types";
import { ProductCard } from "@/components/menu/ProductCard";
import { ProductModal } from "@/components/menu/ProductModal";
import { Button } from "@/components/ui/Button";
import { useCart } from "@/contexts/CartContext";
import { useCatalog } from "@/contexts/CatalogContext";
import { formatCurrency } from "@/lib/utils";
import { cn } from "@/lib/utils";

type CategoryFilter = "todos" | ProductCategory;

const steps = [
  {
    icon: UtensilsCrossed,
    title: "Monte seu pedido",
    text: "Escolha espetinhos, combos e acompanhamentos direto no cardápio.",
  },
  {
    icon: ChefHat,
    title: "A brasa acende",
    text: "Nosso churrasqueiro prepara tudo na hora do pedido, no ponto certo.",
  },
  {
    icon: Bike,
    title: "Chega quentinho",
    text: "Embalamos com cuidado e enviamos para o seu endereço em até 55 min.",
  },
];

export function MenuPage() {
  const { openCart, count, subtotal } = useCart();
  const { categories, products, loading, error, restaurantSettings } = useCatalog();
  const [category, setCategory] = useState<CategoryFilter>("todos");
  const [search, setSearch] = useState("");
  const [lastAdded, setLastAdded] = useState<Product | null>(null);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  useEffect(() => {
    if (!lastAdded) return;
    const timer = window.setTimeout(() => setLastAdded(null), 3200);
    return () => window.clearTimeout(timer);
  }, [lastAdded]);

  const publicCategories = useMemo(
    () => categories.filter((item) => item.ativo),
    [categories],
  );
  const publicProducts = useMemo(
    () => products.filter((item) => item.ativo !== false),
    [products],
  );

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return publicProducts.filter((product) => {
      const matchesCategory = category === "todos" || product.categoria === category;
      const matchesTerm =
        !term ||
        product.nome.toLowerCase().includes(term) ||
        product.descricao.toLowerCase().includes(term);
      return matchesCategory && matchesTerm;
    });
  }, [publicProducts, category, search]);

  const groups = useMemo(
    () =>
      publicCategories
        .map((cat) => ({
          ...cat,
          products: filtered.filter((product) => product.categoria === cat.slug),
        }))
        .filter((group) => group.products.length > 0),
    [publicCategories, filtered],
  );

  const totalItems = publicProducts.length;

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden bg-carvao-950 text-creme">
        <div
          className="pointer-events-none absolute -left-40 -top-40 h-[520px] w-[520px] rounded-full bg-brasa-600/20 blur-[120px]"
          aria-hidden
        />
        <div
          className="pointer-events-none absolute -bottom-40 right-0 h-[420px] w-[420px] rounded-full bg-mel-500/10 blur-[100px]"
          aria-hidden
        />

        <div className="relative mx-auto grid w-full max-w-7xl items-center gap-12 px-4 pb-16 pt-14 sm:px-6 min-[900px]:grid-cols-[1.05fr_0.95fr] lg:px-8 lg:pb-24 lg:pt-20">
          <div className="animate-fade-up">
            <div className="inline-flex items-center gap-2 rounded-full border border-mel-400/25 bg-mel-400/10 px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-mel-300">
              <span className="relative flex h-1.5 w-1.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-mel-300 opacity-75" />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-mel-400" />
              </span>
              Delivery aberto · Ter a Dom
            </div>

            <h1 className="mt-6 max-w-xl font-display text-[42px] font-extrabold leading-[1.02] tracking-[-0.03em] text-creme sm:text-[56px] lg:text-[64px]">
              Espetinho na brasa,{" "}
              <span className="relative inline-block text-mel-300">
                do jeito
                <svg
                  className="absolute -bottom-2 left-0 h-3 w-full text-mel-400/50"
                  viewBox="0 0 200 12"
                  fill="none"
                  preserveAspectRatio="none"
                  aria-hidden
                >
                  <path
                    d="M2 8.5C42 3.5 96 2.5 198 7"
                    stroke="currentColor"
                    strokeWidth="4"
                    strokeLinecap="round"
                  />
                </svg>
              </span>{" "}
              que o fogo faz.
            </h1>

            <p className="mt-6 max-w-lg text-[15px] leading-relaxed text-creme/60 sm:text-base">
              Cortes selecionados, tempero da casa e carvão de verdade. Monte seu combo,
              finalize em poucos cliques e receba quentinho em casa.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Button
                size="lg"
                onClick={() =>
                  document.getElementById("menu")?.scrollIntoView({ behavior: "smooth" })
                }
              >
                <Flame className="h-5 w-5" />
                Pedir espetinhos
              </Button>
              <Button
                size="lg"
                variant="outline"
                className="border-white/15 bg-white/5 text-creme hover:border-white/25 hover:bg-white/10"
                onClick={() =>
                  document.getElementById("como-funciona")?.scrollIntoView({ behavior: "smooth" })
                }
              >
                Como funciona
              </Button>
            </div>

            <div className="mt-9 flex flex-wrap items-center gap-x-7 gap-y-4">
              <div className="flex items-center gap-2">
                <Star className="h-4 w-4 fill-mel-400 text-mel-400" />
                <span className="text-sm font-semibold">4,9</span>
                <span className="text-xs text-creme/60">· +1.200 pedidos</span>
              </div>
              <div className="flex items-center gap-2 text-sm text-creme/60">
                <Timer className="h-4 w-4 text-mel-400" />
                Entrega em até {restaurantSettings.tempoEntregaMax} min
              </div>
              <div className="flex items-center gap-2 text-sm text-creme/60">
                <BadgeCheck className="h-4 w-4 text-mel-400" />
                Pagamento na entrega ou online
              </div>
            </div>
          </div>

          <div className="relative hidden min-[900px]:block">
            <div className="relative mx-auto aspect-[4/5] w-full max-w-[440px]">
              <div className="absolute inset-0 rotate-3 rounded-[2.5rem] border border-white/10 bg-white/[0.03]" />
              <div className="relative h-full overflow-hidden rounded-[2rem] border border-white/10 shadow-float">
                <img
                  src="https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=1000&q=80"
                  alt="Espetinho de carne na brasa"
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-carvao-950 via-carvao-950/15 to-transparent" />
                <div className="absolute bottom-5 left-5 right-5 rounded-2xl border border-white/10 bg-carvao-950/75 p-4 backdrop-blur-md">
                  <div className="flex items-center gap-3">
                    <span className="grid h-11 w-11 place-items-center rounded-xl bg-mel-400 text-xl text-brasa-900">
                      🥩
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold">Espetinho de Picanha</p>
                      <p className="text-xs text-creme/50">O mais pedido da casa</p>
                    </div>
                    <span className="ml-auto font-display text-base font-extrabold text-mel-300">
                      {formatCurrency(14.9)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="absolute -left-7 top-10 animate-fade-up rounded-2xl border border-white/10 bg-white/95 px-4 py-3 text-carvao-950 shadow-float">
                <p className="text-[10px] font-bold uppercase tracking-wider text-carvao-400">
                  Preparo
                </p>
                <p className="mt-0.5 flex items-center gap-1.5 text-sm font-bold">
                  <Clock className="h-4 w-4 text-brasa-500" />
                  Na hora
                </p>
              </div>

              <div className="absolute -right-6 bottom-32 rounded-2xl border border-mel-300/40 bg-mel-400 px-4 py-3 text-carvao-950 shadow-float">
                <p className="text-[10px] font-bold uppercase tracking-wider text-carvao-950/65">
                  Combo para 2
                </p>
                <p className="mt-0.5 font-display text-sm font-extrabold">R$ 79,90</p>
              </div>
            </div>
          </div>
        </div>

        <div className="relative border-t border-white/10">
          <div className="mx-auto grid w-full max-w-7xl grid-cols-2 divide-x divide-white/10 px-4 sm:px-6 lg:grid-cols-4 lg:px-8">
            {[
              { label: "Cortes no cardápio", value: "+12" },
              { label: "Avaliação média", value: "4,9 ★" },
              { label: "Tempo de entrega", value: "55 min" },
              { label: "Pedido mínimo", value: formatCurrency(restaurantSettings.pedidoMinimo) },
            ].map((stat, index) => (
              <div
                key={stat.label}
                className={cn(
                  "px-4 py-5 sm:px-6",
                  index >= 2 ? "hidden lg:block" : "",
                )}
              >
                <p className="font-display text-xl font-extrabold text-creme">{stat.value}</p>
                <p className="mt-0.5 text-[11px] font-medium uppercase tracking-wide text-creme/55">
                  {stat.label}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Menu */}
      <section id="menu" className="mx-auto w-full max-w-7xl scroll-mt-24 px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.18em] text-brasa-600">
              <Sparkles className="h-3.5 w-3.5 text-mel-600" />
              Cardápio da casa
            </div>
            <h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-carvao-950 sm:text-4xl">
              Escolha o que vai para a brasa
            </h2>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-carvao-500">
              {totalItems} itens preparados na hora. Adicione ao carrinho e monte o pedido
              perfeito — sem pressa, sem complicação.
            </p>
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-carvao-400" />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Buscar no cardápio..."
              aria-label="Buscar no cardápio"
              className="h-11 w-full rounded-xl border border-carvao-200 bg-white pl-10 pr-10 text-sm shadow-sm outline-none transition placeholder:text-carvao-400 focus:border-brasa-500 focus:ring-4 focus:ring-brasa-500/10"
            />
            {search ? (
              <button
                type="button"
                onClick={() => setSearch("")}
                aria-label="Limpar busca"
                className="absolute right-2.5 top-1/2 grid h-6 w-6 -translate-y-1/2 place-items-center rounded-md text-carvao-400 hover:bg-carvao-100 hover:text-carvao-700"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            ) : null}
          </div>
        </div>

        <div className="no-scrollbar mt-7 flex gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setCategory("todos")}
            className={cn(
              "h-10 shrink-0 rounded-xl border px-4 text-sm font-semibold transition",
              category === "todos"
                ? "border-mel-400 bg-mel-100 text-brasa-900 shadow-sm"
                : "border-carvao-200 bg-white text-carvao-600 hover:border-carvao-300 hover:text-carvao-950",
            )}
          >
            Todos os itens
          </button>
          {publicCategories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategory(cat.slug)}
              className={cn(
                "h-10 shrink-0 rounded-xl border px-4 text-sm font-semibold transition",
                category === cat.slug
                  ? "border-mel-400 bg-mel-100 text-brasa-900 shadow-sm"
                  : "border-carvao-200 bg-white text-carvao-600 hover:border-carvao-300 hover:text-carvao-950",
              )}
            >
              <span className="mr-1.5">{cat.emoji}</span>
              {cat.label}
            </button>
          ))}
        </div>

        {error ? (
          <div className="mt-6 flex items-start gap-3 rounded-2xl border border-brasa-200 bg-brasa-50 px-4 py-3.5">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-brasa-700" />
            <div>
              <p className="text-sm font-semibold text-brasa-900">
                Cardápio exibido em modo local
              </p>
              <p className="mt-0.5 text-xs leading-relaxed text-brasa-800/80">
                {error} As alterações feitas no admin ficam salvas neste navegador.
              </p>
            </div>
          </div>
        ) : null}

        {loading && publicProducts.length === 0 ? (
          <div className="mt-10 grid place-items-center rounded-2xl border border-carvao-200 bg-white px-6 py-20">
            <Loader2 className="h-7 w-7 animate-spin text-brasa-500" />
            <p className="mt-3 text-sm text-carvao-500">Acendendo a brasa...</p>
          </div>
        ) : groups.length === 0 ? (
          <div className="mt-10 rounded-2xl border border-dashed border-carvao-300 bg-white/60 px-6 py-16 text-center">
            <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-carvao-100 text-2xl">
              🔍
            </div>
            <h3 className="mt-4 font-display text-lg font-bold text-carvao-950">
              Nada encontrado por aqui
            </h3>
            <p className="mt-1 text-sm text-carvao-500">
              Tente outro termo ou veja o cardápio completo.
            </p>
            <Button
              variant="outline"
              className="mt-5"
              onClick={() => {
                setSearch("");
                setCategory("todos");
              }}
            >
              Limpar filtros
            </Button>
          </div>
        ) : (
          <div className="mt-10 space-y-12">
            {groups.map((group) => (
              <div key={group.id}>
                <div className="flex items-end justify-between gap-4 border-b border-carvao-200 pb-3">
                  <div>
                    <h3 className="font-display text-xl font-extrabold tracking-tight text-carvao-950">
                      <span className="mr-2">{group.emoji}</span>
                      {group.label}
                    </h3>
                    <p className="mt-0.5 text-xs text-carvao-500">{group.description}</p>
                  </div>
                  <span className="shrink-0 text-xs font-medium text-carvao-400">
                    {group.products.length} {group.products.length === 1 ? "item" : "itens"}
                  </span>
                </div>
                <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {group.products.map((product) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      onSelect={setSelectedProduct}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Como funciona */}
      <section id="como-funciona" className="border-y border-carvao-200 bg-white scroll-mt-24">
        <div className="mx-auto w-full max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
          <div className="max-w-2xl">
            <div className="text-[11px] font-bold uppercase tracking-[0.18em] text-brasa-600">
              Simples do começo ao fim
            </div>
            <h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-carvao-950 sm:text-4xl">
              Do clique ao prato, tudo no ponto
            </h2>
          </div>

          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {steps.map((step, index) => (
              <div
                key={step.title}
                className="relative rounded-2xl border border-carvao-200 bg-creme p-6"
              >
                <span className="absolute right-5 top-5 font-display text-3xl font-extrabold text-carvao-200">
                  0{index + 1}
                </span>
                <span className="grid h-11 w-11 place-items-center rounded-xl bg-carvao-950 text-creme">
                  <step.icon className="h-5 w-5" strokeWidth={1.9} />
                </span>
                <h3 className="mt-4 font-display text-lg font-bold text-carvao-950">
                  {step.title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-carvao-500">
                  {step.title === "Chega quentinho"
                    ? `Embalamos com cuidado e enviamos para o seu endereço em até ${restaurantSettings.tempoEntregaMax} min.`
                    : step.text}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Delivery */}
      <section id="delivery" className="mx-auto w-full max-w-7xl scroll-mt-24 px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
        <div className="overflow-hidden rounded-3xl bg-carvao-950 text-creme">
          <div className="grid gap-0 lg:grid-cols-[1.1fr_0.9fr]">
            <div className="p-7 sm:p-10 lg:p-12">
              <div className="inline-flex items-center gap-2 rounded-full border border-mel-400/25 bg-mel-400/10 px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-mel-300">
                <Bike className="h-3.5 w-3.5" />
                Delivery próprio
              </div>
              <h2 className="mt-5 font-display text-3xl font-extrabold leading-tight tracking-tight text-creme sm:text-4xl">
                A brasa vai até você.
              </h2>
              <p className="mt-3 max-w-md text-sm leading-relaxed text-creme/55">
                Entregamos em toda a região com embalagem térmica. Pedido mínimo de{" "}
                {formatCurrency(restaurantSettings.pedidoMinimo)} e taxa de entrega de{" "}
                {formatCurrency(restaurantSettings.taxaEntregaPadrao)}.
              </p>

              <div className="mt-7 grid gap-4 sm:grid-cols-2">
                <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
                  <Clock className="h-5 w-5 text-mel-400" />
                  <p className="mt-2 text-sm font-semibold">Horário</p>
                  <p className="mt-1 text-xs text-creme/50">{restaurantSettings.horario}</p>
                </div>
                <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
                  <MapPin className="h-5 w-5 text-mel-400" />
                  <p className="mt-2 text-sm font-semibold">Área de entrega</p>
                  <p className="mt-1 text-xs text-creme/50">
                    Raio de 8 km · consulte seu CEP no checkout
                  </p>
                </div>
                <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
                  <CreditCard className="h-5 w-5 text-mel-400" />
                  <p className="mt-2 text-sm font-semibold">Pagamento</p>
                  <p className="mt-1 text-xs text-creme/50">Pix, cartão ou dinheiro na entrega</p>
                </div>
                <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
                  <ShoppingBag className="h-5 w-5 text-mel-400" />
                  <p className="mt-2 text-sm font-semibold">Embalagem térmica</p>
                  <p className="mt-1 text-xs text-creme/50">Seu espeto chega quentinho</p>
                </div>
              </div>
            </div>

            <div className="relative min-h-[280px] lg:min-h-0">
              <img
                src="https://images.unsplash.com/photo-1529193591184-b1d58069ecdd?auto=format&fit=crop&w=900&q=80"
                alt="Churrasco na brasa"
                className="absolute inset-0 h-full w-full object-cover"
                loading="lazy"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-carvao-950 via-carvao-950/20 to-transparent lg:bg-gradient-to-r lg:from-carvao-950 lg:via-carvao-950/10" />
              <div className="absolute bottom-6 left-6 right-6 rounded-2xl border border-white/10 bg-carvao-950/80 p-4 backdrop-blur-md lg:hidden">
                <p className="flex items-center gap-2 text-sm font-semibold">
                  <Flame className="h-4 w-4 text-mel-400" />
                  Pedido mínimo {formatCurrency(restaurantSettings.pedidoMinimo)}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Floating cart summary */}
      {count > 0 ? (
        <div className="fixed inset-x-0 bottom-4 z-30 mx-auto w-[calc(100%-2rem)] max-w-sm animate-fade-up">
          <button
            type="button"
            onClick={openCart}
            className="flex w-full items-center gap-3 rounded-2xl bg-carvao-950 p-2 pl-4 text-left text-creme shadow-float ring-1 ring-white/10 transition hover:bg-carvao-900"
          >
            <span className="relative grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-mel-400 text-brasa-900">
              <ShoppingBag className="h-5 w-5" />
              <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-white px-1 text-[10px] font-bold text-carvao-950">
                {count}
              </span>
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[11px] font-medium text-creme/50">
                Seu pedido
              </span>
              <span className="block text-sm font-bold">{formatCurrency(subtotal)}</span>
            </span>
            <span className="flex items-center gap-1.5 rounded-xl bg-mel-400 px-3.5 py-2.5 text-xs font-bold text-brasa-900">
              Ver carrinho
              <ArrowRight className="h-3.5 w-3.5" />
            </span>
          </button>
        </div>
      ) : null}

      {/* Add-to-cart toast */}
      {lastAdded ? (
        <div
          role="status"
          aria-live="polite"
          className="fixed inset-x-0 bottom-24 z-40 mx-auto flex w-[calc(100%-2rem)] max-w-sm items-center gap-3 rounded-xl border border-carvao-200 bg-white p-3 shadow-float animate-fade-up lg:inset-x-auto lg:bottom-6 lg:right-6 lg:mx-0"
        >
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-success-100 text-success-700">
            <BadgeCheck className="h-5 w-5" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-medium text-carvao-400">Adicionado ao carrinho</p>
            <p className="truncate text-sm font-semibold text-carvao-950">{lastAdded.nome}</p>
          </div>
          <button
            type="button"
            onClick={openCart}
            className="shrink-0 rounded-lg bg-carvao-950 px-3 py-2 text-xs font-bold text-creme hover:bg-mel-400 hover:text-brasa-900"
          >
            Ver
          </button>
        </div>
      ) : null}

      {/* Login CTA strip */}
      <section className="mx-auto w-full max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-brasa-200 bg-brasa-50 px-6 py-6 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brasa-500/10 text-brasa-700">
              <Flame className="h-5 w-5" />
            </span>
            <div>
              <p className="font-display text-base font-bold text-carvao-950">
                Primeira vez por aqui?
              </p>
              <p className="mt-0.5 text-sm text-carvao-600">
                Crie sua conta e finalize o pedido com endereço salvo.
              </p>
            </div>
          </div>
          <Link
            to="/cadastro"
            className="inline-flex h-10 shrink-0 items-center gap-2 rounded-xl bg-carvao-950 px-4 text-sm font-semibold text-creme transition hover:bg-mel-400 hover:text-brasa-900"
          >
            Criar minha conta
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      <ProductModal
        product={selectedProduct}
        open={Boolean(selectedProduct)}
        onClose={() => setSelectedProduct(null)}
        onAdded={setLastAdded}
      />

    </div>
  );
}
