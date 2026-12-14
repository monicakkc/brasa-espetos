import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  Bike,
  CheckCircle2,
  ChefHat,
  Clock,
  Flame,
  Loader2,
  MapPin,
  MessageCircle,
  ReceiptText,
  ShoppingBag,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { useAuth } from "@/contexts/AuthContext";
import { RESTAURANT } from "@/data/menu";
import { fetchOrder, subscribeToOrders } from "@/lib/orders";
import {
  ORDER_STATUS_LABEL,
  ORDER_STATUS_STEP,
  cn,
  formatCurrency,
  formatDateTime,
  maskCep,
  orderStatusBadgeVariant,
} from "@/lib/utils";
import type { OrderStatus, OrderView, PaymentMethod } from "@/types";

const timeline: Array<{ id: OrderStatus; label: string; icon: typeof Flame }> = [
  { id: "novo", label: "Pedido recebido", icon: ReceiptText },
  { id: "preparando", label: "Na brasa", icon: ChefHat },
  { id: "saindo", label: "Saiu para entrega", icon: Bike },
  { id: "entregue", label: "Entregue", icon: CheckCircle2 },
];

const paymentLabels: Record<PaymentMethod, string> = {
  pix: "Pix",
  cartao: "Cartão",
  dinheiro: "Dinheiro",
};

export function OrderStatusPage() {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const [order, setOrder] = useState<OrderView | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [liveUpdate, setLiveUpdate] = useState(false);

  const isNew = searchParams.get("novo") === "1";

  const loadOrder = useCallback(
    async (silent = false) => {
      if (!id || !user) return;
      if (!silent) setLoading(true);
      try {
        const result = await fetchOrder(id, user.id);
        if (!result) {
          setError("Pedido não encontrado ou sem permissão de acesso.");
          setOrder(null);
          return;
        }
        setError(null);
        setOrder(result);
      } catch (loadError) {
        setError(
          loadError instanceof Error
            ? loadError.message
            : "Não foi possível carregar o pedido.",
        );
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [id, user],
  );

  useEffect(() => {
    if (!id || !user) return;
    let active = true;

    void loadOrder();

    const unsubscribe = subscribeToOrders(() => {
      if (!active) return;
      setLiveUpdate(true);
      void loadOrder(true);
    }, id);

    return () => {
      active = false;
      unsubscribe();
    };
  }, [id, user, loadOrder]);

  const currentStep = useMemo(
    () => (order ? ORDER_STATUS_STEP[order.status] : -1),
    [order],
  );

  const whatsappLink = order
    ? `https://wa.me/${RESTAURANT.whatsapp}?text=${encodeURIComponent(
        `Olá! Gostaria de falar sobre o pedido #${order.numero}.`,
      )}`
    : "#";

  if (loading) {
    return (
      <div className="mx-auto grid w-full max-w-3xl place-items-center px-4 py-24 sm:px-6">
        <Loader2 className="h-8 w-8 animate-spin text-brasa-500" />
        <p className="mt-3 text-sm text-carvao-500">Buscando seu pedido...</p>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-20 sm:px-6">
        <div className="rounded-3xl border border-carvao-200 bg-white p-10 text-center shadow-sm">
          <div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-carvao-100 text-3xl">
            🔎
          </div>
          <h1 className="mt-5 font-display text-2xl font-extrabold text-carvao-950">
            Pedido não encontrado
          </h1>
          <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-carvao-500">
            {error ?? "Este pedido não existe ou não pertence à sua conta."}
          </p>
          <Button className="mt-6" onClick={() => (window.location.href = "/")}>
            <ShoppingBag className="h-4 w-4" />
            Voltar ao cardápio
          </Button>
        </div>
      </div>
    );
  }

  const cancelled = order.status === "cancelado";
  const totalItems = order.itens.reduce((total, item) => total + item.quantidade, 0);

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-carvao-500 transition hover:text-carvao-900"
      >
        <ArrowLeft className="h-4 w-4" />
        Voltar ao cardápio
      </Link>

      {isNew ? (
        <div className="mt-5 flex items-start gap-3 rounded-2xl border border-success-200 bg-success-50 px-4 py-4">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-success-600" />
          <div>
            <p className="text-sm font-bold text-success-900">Pedido enviado com sucesso!</p>
            <p className="mt-0.5 text-xs leading-relaxed text-success-800/80">
              A cozinha já recebeu seu pedido. Acompanhe o status por esta página.
            </p>
          </div>
        </div>
      ) : null}

      <div className="mt-6 overflow-hidden rounded-3xl bg-carvao-950 text-creme">
        <div className="relative px-6 py-8 sm:px-8">
          <div
            className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-brasa-600/25 blur-3xl"
            aria-hidden
          />
          <div className="relative flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-brasa-300">
                Pedido #{order.numero}
              </p>
              <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
                {cancelled ? "Pedido cancelado" : ORDER_STATUS_LABEL[order.status]}
              </h1>
              <p className="mt-2 flex items-center gap-2 text-sm text-creme/60">
                <Clock className="h-4 w-4 text-brasa-400" />
                Feito em {formatDateTime(order.criadoEm)}
              </p>
              {order.previsaoEntrega && !cancelled ? (
                <p className="mt-1 text-sm text-creme/60">
                  Previsão de chegada: {formatDateTime(order.previsaoEntrega)}
                </p>
              ) : null}
            </div>
            <div className="flex flex-col items-start gap-2">
              <Badge
                variant={orderStatusBadgeVariant(order.status)}
                className="normal-case"
              >
                {ORDER_STATUS_LABEL[order.status]}
              </Badge>
              <span className="inline-flex items-center gap-1.5 text-[10px] text-creme/60">
                <span
                  className={cn(
                    "h-1.5 w-1.5 rounded-full",
                    liveUpdate ? "bg-success-400" : "animate-pulse bg-brasa-400",
                  )}
                />
                {liveUpdate
                  ? "Status atualizado agora"
                  : "Acompanhamento em tempo real"}
              </span>
            </div>
          </div>
        </div>

        {!cancelled ? (
          <div className="border-t border-white/10 px-6 py-5 sm:px-8">
            <ol className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {timeline.map((step, index) => {
                const done = currentStep >= index;
                const active = currentStep === index;
                return (
                  <li key={step.id} className="flex items-start gap-2.5">
                    <span
                      className={`grid h-8 w-8 shrink-0 place-items-center rounded-full border ${
                        done
                          ? "border-mel-400 bg-mel-400 text-brasa-900"
                          : "border-white/15 bg-white/5 text-creme/55"
                      }`}
                    >
                      <step.icon className="h-4 w-4" />
                    </span>
                    <div>
                      <p
                        className={`text-xs font-semibold ${
                          active ? "text-brasa-300" : done ? "text-creme" : "text-creme/55"
                        }`}
                      >
                        {step.label}
                      </p>
                      <p className="mt-0.5 text-[10px] text-creme/55">
                        {done ? "Concluído" : "Aguardando"}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>
        ) : null}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <section className="rounded-2xl border border-carvao-200 bg-white">
          <div className="flex items-center gap-2.5 border-b border-carvao-100 px-5 py-4">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-carvao-100 text-carvao-700">
              <ShoppingBag className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-sm font-bold text-carvao-950">Itens do pedido</h2>
              <p className="text-[11px] text-carvao-400">
                {totalItems} {totalItems === 1 ? "item" : "itens"}
              </p>
            </div>
          </div>

          <ul className="divide-y divide-carvao-100 px-5">
            {order.itens.map((item) => (
              <li key={item.id} className="py-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-carvao-950">
                      {item.quantidade}x {item.nomeProduto}
                    </p>
                    <p className="mt-0.5 text-xs text-carvao-500">
                      {formatCurrency(item.precoUnitario)} cada
                    </p>
                    {item.adicionais.length > 0 ? (
                      <ul className="mt-1 space-y-0.5">
                        {item.adicionais.map((addon) => (
                          <li
                            key={addon.id}
                            className="text-[11px] leading-snug text-carvao-400"
                          >
                            + {addon.quantidade > 1 ? `${addon.quantidade}x ` : ""}
                            {addon.nome} ({formatCurrency(addon.preco)})
                          </li>
                        ))}
                      </ul>
                    ) : null}
                    {item.observacao ? (
                      <p className="mt-1 text-[11px] italic leading-snug text-carvao-400">
                        “{item.observacao}”
                      </p>
                    ) : null}
                  </div>
                  <span className="shrink-0 text-sm font-bold text-carvao-950">
                    {formatCurrency(item.total)}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <div className="space-y-6">
          <section className="rounded-2xl border border-carvao-200 bg-white p-5">
            <div className="flex items-center gap-2.5">
              <span className="grid h-8 w-8 place-items-center rounded-lg bg-carvao-100 text-carvao-700">
                <MapPin className="h-4 w-4" />
              </span>
              <h2 className="text-sm font-bold text-carvao-950">Entrega</h2>
            </div>

            {order.endereco ? (
              <div className="mt-3 rounded-xl bg-creme p-4 text-sm leading-relaxed text-carvao-700">
                <p className="font-semibold text-carvao-900">
                  {order.endereco.endereco}, {order.endereco.numero}
                  {order.endereco.complemento ? ` — ${order.endereco.complemento}` : ""}
                </p>
                <p className="mt-1 text-xs text-carvao-500">
                  {order.endereco.bairro} · {order.endereco.cidade}/{order.endereco.estado} ·
                  CEP {maskCep(order.endereco.cep)}
                </p>
                <p className="mt-1 text-xs text-carvao-500">
                  Contato: {order.clienteWhatsapp || "—"}
                </p>
              </div>
            ) : (
              <p className="mt-3 text-sm text-carvao-500">Retirada no restaurante.</p>
            )}

            {order.observacoes ? (
              <div className="mt-3 rounded-xl border border-carvao-200 px-3.5 py-3 text-xs leading-relaxed text-carvao-600">
                <strong className="text-carvao-900">Observação:</strong> {order.observacoes}
              </div>
            ) : null}
          </section>

          <section className="rounded-2xl border border-carvao-200 bg-white p-5">
            <div className="flex items-center gap-2.5">
              <span className="grid h-8 w-8 place-items-center rounded-lg bg-carvao-100 text-carvao-700">
                <ReceiptText className="h-4 w-4" />
              </span>
              <h2 className="text-sm font-bold text-carvao-950">Resumo</h2>
            </div>

            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex items-center justify-between">
                <dt className="text-carvao-500">Subtotal</dt>
                <dd className="font-medium text-carvao-900">
                  {formatCurrency(order.subtotal)}
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-carvao-500">Taxa de entrega</dt>
                <dd className="font-medium text-carvao-900">
                  {formatCurrency(order.taxaEntrega)}
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-carvao-500">Pagamento</dt>
                <dd className="font-medium text-carvao-900">
                  {paymentLabels[order.formaPagamento]}
                </dd>
              </div>
              {order.trocoPara ? (
                <div className="flex items-center justify-between">
                  <dt className="text-carvao-500">Troco para</dt>
                  <dd className="font-medium text-carvao-900">
                    {formatCurrency(order.trocoPara)}
                  </dd>
                </div>
              ) : null}
            </dl>

            <div className="mt-3 flex items-end justify-between border-t border-carvao-100 pt-3">
              <span className="text-sm font-semibold text-carvao-700">Total</span>
              <span className="font-display text-2xl font-extrabold text-carvao-950">
                {formatCurrency(order.total)}
              </span>
            </div>
          </section>

          <div className="flex flex-col gap-2">
            <a
              href={whatsappLink}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-success-200 bg-success-50 px-4 text-sm font-semibold text-success-800 transition hover:bg-success-100"
            >
              <MessageCircle className="h-4 w-4" />
              Falar com a loja no WhatsApp
            </a>
            <Link
              to="/"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-carvao-200 bg-white px-4 text-sm font-semibold text-carvao-800 transition hover:bg-carvao-50"
            >
              <Flame className="h-4 w-4 text-brasa-600" />
              Pedir novamente
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
