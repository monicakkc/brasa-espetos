import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  Flame,
  Loader2,
  RefreshCw,
  Search,
  Sparkles,
  Truck,
} from "lucide-react";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { OrderCard } from "@/components/admin/OrderCard";
import { OrderDetailsModal } from "@/components/admin/OrderDetailsModal";
import { Badge } from "@/components/ui/Badge";
import { Button, buttonClasses } from "@/components/ui/Button";
import { useAuth } from "@/contexts/AuthContext";
import { useCatalog } from "@/contexts/CatalogContext";
import { useAdminOrders } from "@/hooks/useAdminOrders";
import {
  canTransitionOrder,
  nextOrderStatus,
  seedDemoOrders,
} from "@/lib/orders";
import {
  ORDER_STATUS_LABEL,
  cn,
  formatCurrency,
  formatElapsed,
  onlyDigits,
} from "@/lib/utils";
import type { OrderStatus, OrderView } from "@/types";

const COLUMNS: Array<{
  status: OrderStatus;
  title: string;
  description: string;
  dot: string;
  surface: string;
  border: string;
  emoji: string;
}> = [
  {
    status: "novo",
    title: "Pendente",
    description: "Aguardando aceite",
    dot: "bg-mel-500",
    surface: "bg-mel-50/70",
    border: "border-mel-200",
    emoji: "🧾",
  },
  {
    status: "preparando",
    title: "Em preparo",
    description: "Na brasa agora",
    dot: "bg-brasa-600",
    surface: "bg-brasa-50/70",
    border: "border-brasa-200",
    emoji: "🔥",
  },
  {
    status: "saindo",
    title: "Saiu para entrega",
    description: "A caminho do cliente",
    dot: "bg-carvao-800",
    surface: "bg-carvao-100/70",
    border: "border-carvao-200",
    emoji: "🛵",
  },
  {
    status: "entregue",
    title: "Entregue",
    description: "Últimas 48 horas",
    dot: "bg-success-500",
    surface: "bg-success-50/60",
    border: "border-success-200",
    emoji: "✅",
  },
];

const DELIVERED_WINDOW_MS = 48 * 60 * 60 * 1000;

function isVisibleOnBoard(order: OrderView) {
  if (order.status !== "entregue") return true;
  const timestamp = new Date(
    order.entregueEm ?? order.atualizadoEm ?? order.criadoEm,
  ).getTime();
  return Date.now() - timestamp <= DELIVERED_WINDOW_MS;
}

interface Feedback {
  tone: "success" | "error";
  message: string;
}

export function AdminKanbanPage() {
  const { mode } = useAuth();
  const { products } = useCatalog();
  const {
    orders,
    loading,
    refreshing,
    error,
    live,
    updatedAt,
    refresh,
    changeStatus,
  } = useAdminOrders();

  const [searchParams, setSearchParams] = useSearchParams();
  const pedidoParam = searchParams.get("pedido");
  const [selectedId, setSelectedId] = useState<string | null>(pedidoParam);
  const [query, setQuery] = useState("");
  const [dragOrder, setDragOrder] = useState<OrderView | null>(null);
  const [overStatus, setOverStatus] = useState<OrderStatus | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [, setTick] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => setTick((tick) => tick + 1), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    setSelectedId(pedidoParam);
  }, [pedidoParam]);

  useEffect(() => {
    if (!feedback) return;
    const timer = window.setTimeout(() => setFeedback(null), 4500);
    return () => window.clearTimeout(timer);
  }, [feedback]);

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return orders;
    return orders.filter((order) => {
      return (
        String(order.numero).includes(term) ||
        order.clienteNome.toLowerCase().includes(term) ||
        (order.endereco?.bairro ?? "").toLowerCase().includes(term) ||
        onlyDigits(order.clienteWhatsapp).includes(onlyDigits(term))
      );
    });
  }, [orders, query]);

  const visibleOrders = useMemo(
    () => filtered.filter(isVisibleOnBoard),
    [filtered],
  );

  const columns = useMemo(
    () =>
      COLUMNS.map((column) => {
        const items = visibleOrders
          .filter((order) => order.status === column.status)
          .sort((a, b) => {
            const diff =
              new Date(a.criadoEm).getTime() - new Date(b.criadoEm).getTime();
            return column.status === "entregue" ? -diff : diff;
          });
        const revenue = items.reduce((total, order) => total + order.total, 0);
        return { ...column, items, revenue };
      }),
    [visibleOrders],
  );

  const cancelled = useMemo(
    () => filtered.filter((order) => order.status === "cancelado"),
    [filtered],
  );

  const selectedOrder = selectedId
    ? orders.find((order) => order.id === selectedId) ?? null
    : null;

  const activeCount = orders.filter(
    (order) => order.status === "novo" || order.status === "preparando" || order.status === "saindo",
  ).length;

  const openDetails = (order: OrderView) => {
    setSelectedId(order.id);
    const next = new URLSearchParams(searchParams);
    next.set("pedido", order.id);
    setSearchParams(next, { replace: true });
  };

  const closeDetails = () => {
    setSelectedId(null);
    if (searchParams.has("pedido")) {
      const next = new URLSearchParams(searchParams);
      next.delete("pedido");
      setSearchParams(next, { replace: true });
    }
  };

  const handleMove = async (order: OrderView, status: OrderStatus) => {
    if (order.status === status) return;

    if (!canTransitionOrder(order.status, status)) {
      setFeedback({
        tone: "error",
        message: `Não é possível mover #${order.numero} de “${ORDER_STATUS_LABEL[order.status]}” para “${ORDER_STATUS_LABEL[status]}”. Siga o fluxo: Pendente → Em preparo → Saiu para entrega → Entregue.`,
      });
      return;
    }

    setBusyId(order.id);
    try {
      await changeStatus(order.id, status);
      setFeedback({
        tone: "success",
        message: `Pedido #${order.numero} movido para “${ORDER_STATUS_LABEL[status]}”.`,
      });
    } catch (moveError) {
      setFeedback({
        tone: "error",
        message:
          moveError instanceof Error
            ? moveError.message
            : "Não foi possível atualizar o pedido.",
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleSeed = async () => {
    const created = seedDemoOrders(products);
    if (created.length === 0) {
      setFeedback({
        tone: "error",
        message: "Cadastre produtos no cardápio antes de gerar pedidos de exemplo.",
      });
      return;
    }
    setFeedback({
      tone: "success",
      message: `${created.length} pedidos de exemplo criados no modo demonstração.`,
    });
    await refresh({ silent: true });
  };

  const updatedLabel = updatedAt
    ? new Intl.DateTimeFormat("pt-BR", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      }).format(updatedAt)
    : "—";

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Operação em tempo real"
        title="Kanban de pedidos"
        description="Arraste os cartões entre as colunas para acompanhar cada pedido do aceite até a entrega. As mudanças aparecem automaticamente para o cliente."
        action={
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={live ? "success" : "outline"} className="gap-1.5 normal-case">
              <span
                className={cn(
                  "h-1.5 w-1.5 rounded-full",
                  live ? "animate-pulse bg-success-500" : "bg-carvao-300",
                )}
              />
              {live ? "Tempo real" : "Manual"}
            </Badge>
            <Button
              size="sm"
              variant="outline"
              loading={refreshing}
              onClick={() => void refresh({ silent: true })}
            >
              {refreshing ? null : <RefreshCw className="h-3.5 w-3.5" />}
              Atualizar
            </Button>
          </div>
        }
      />

      <div className="flex flex-col gap-3 rounded-2xl border border-carvao-200 bg-white px-4 py-3.5 sm:flex-row sm:items-center">
        <div className="flex flex-1 items-center gap-3">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-brasa-50 text-brasa-700">
            <ClipboardList className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-carvao-950">
              {activeCount === 0
                ? "Nenhum pedido em andamento"
                : `${activeCount} ${activeCount === 1 ? "pedido em andamento" : "pedidos em andamento"}`}
            </p>
            <p className="mt-0.5 text-[11px] text-carvao-400">
              {live
                ? `Sincronizado às ${updatedLabel} · atualização automática ativa`
                : `Última atualização às ${updatedLabel}`}
            </p>
          </div>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-carvao-300" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Buscar por cliente, nº ou bairro"
            aria-label="Buscar pedidos"
            className="h-9 w-full rounded-lg border border-carvao-200 bg-creme pl-9 pr-3 text-xs text-carvao-800 placeholder:text-carvao-400 focus:border-brasa-400 focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      {error ? (
        <div className="flex items-start gap-2.5 rounded-xl border border-vinho-200 bg-vinho-50 px-4 py-3 text-xs text-vinho-800">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      ) : null}

      {!loading && orders.length === 0 ? (
        <div className="flex flex-col items-center rounded-2xl border border-dashed border-carvao-300 bg-white px-6 py-10 text-center">
          <div className="grid h-14 w-14 place-items-center rounded-2xl bg-creme text-2xl">
            🍢
          </div>
          <p className="mt-4 text-sm font-bold text-carvao-900">
            O Kanban está pronto, mas ainda não há pedidos
          </p>
          <p className="mt-1 max-w-md text-xs leading-relaxed text-carvao-500">
            Finalize um pedido pelo cardápio para vê-lo aqui. No modo demonstração você
            também pode gerar uma amostra para explorar o fluxo e os relatórios.
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
            <Link to="/" className={buttonClasses({ size: "sm" })}>
              <Flame className="h-3.5 w-3.5" />
              Fazer um pedido
            </Link>
            {mode === "demo" ? (
              <Button size="sm" variant="outline" onClick={() => void handleSeed()}>
                <Sparkles className="h-3.5 w-3.5" />
                Gerar pedidos de exemplo
              </Button>
            ) : null}
          </div>
        </div>
      ) : null}

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {COLUMNS.map((column) => (
            <div
              key={column.status}
              className="flex min-h-[420px] items-center justify-center rounded-2xl border border-carvao-200 bg-white"
            >
              <Loader2 className="h-5 w-5 animate-spin text-brasa-500" />
            </div>
          ))}
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {columns.map((column) => {
            const isOrigin = dragOrder?.status === column.status;
            const isValidTarget = dragOrder
              ? isOrigin || canTransitionOrder(dragOrder.status, column.status)
              : false;
            const isOver = overStatus === column.status;

            return (
              <section
                key={column.status}
                aria-label={`Coluna ${column.title}`}
                onDragOver={(event) => {
                  event.preventDefault();
                  event.dataTransfer.dropEffect = "move";
                  if (overStatus !== column.status) setOverStatus(column.status);
                }}
                onDragLeave={(event) => {
                  if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
                    setOverStatus((current) =>
                      current === column.status ? null : current,
                    );
                  }
                }}
                onDrop={(event) => {
                  event.preventDefault();
                  const id =
                    event.dataTransfer.getData("text/plain") || dragOrder?.id;
                  const order = orders.find((item) => item.id === id);
                  setOverStatus(null);
                  setDragOrder(null);
                  if (order) void handleMove(order, column.status);
                }}
                className={cn(
                  "flex min-h-[420px] flex-col rounded-2xl border transition",
                  column.border,
                  column.surface,
                  dragOrder && !isOrigin && !isValidTarget && "opacity-55",
                  dragOrder && !isOrigin && isValidTarget && "ring-2 ring-success-300",
                  isOver && isValidTarget && "ring-2 ring-brasa-400",
                  isOver && !isValidTarget && "ring-2 ring-vinho-300",
                )}
              >
                <div className="flex items-center justify-between gap-2 border-b border-carvao-200/70 px-4 py-3">
                  <div className="flex items-center gap-2">
                    <span className={`h-2 w-2 rounded-full ${column.dot}`} />
                    <div>
                      <h2 className="text-xs font-bold text-carvao-950">{column.title}</h2>
                      <p className="text-[10px] text-carvao-400">{column.description}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {column.items.length > 0 ? (
                      <span className="hidden text-[10px] font-semibold text-carvao-400 sm:inline">
                        {formatCurrency(column.revenue)}
                      </span>
                    ) : null}
                    <span className="grid h-6 min-w-6 place-items-center rounded-full bg-white px-1.5 text-[10px] font-bold text-carvao-500 shadow-sm">
                      {column.items.length}
                    </span>
                  </div>
                </div>

                <div className="flex flex-1 flex-col gap-2.5 p-3">
                  {column.items.map((order) => (
                    <OrderCard
                      key={order.id}
                      order={order}
                      busy={busyId === order.id}
                      dragging={dragOrder?.id === order.id}
                      onDragStart={(event) => {
                        setDragOrder(order);
                        event.dataTransfer.effectAllowed = "move";
                        event.dataTransfer.setData("text/plain", order.id);
                      }}
                      onDragEnd={() => {
                        setDragOrder(null);
                        setOverStatus(null);
                      }}
                      onOpen={openDetails}
                      onAdvance={(selected) => {
                        const next = nextOrderStatus(selected.status);
                        if (next) void handleMove(selected, next);
                      }}
                    />
                  ))}

                  {column.items.length === 0 ? (
                    <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-carvao-300/80 bg-white/40 px-4 py-8 text-center">
                      <div className="grid h-11 w-11 place-items-center rounded-2xl border border-dashed border-carvao-300 bg-white/70 text-lg">
                        {column.emoji}
                      </div>
                      <p className="mt-3 text-xs font-semibold text-carvao-500">
                        {query ? "Nenhum pedido encontrado" : "Nenhum pedido"}
                      </p>
                      <p className="mt-1 max-w-[180px] text-[11px] leading-relaxed text-carvao-400">
                        {dragOrder
                          ? isValidTarget
                            ? "Solte aqui para mover o pedido."
                            : "Este movimento não é permitido pelo fluxo."
                          : column.status === "novo"
                            ? "Novos pedidos aparecem aqui automaticamente."
                            : "Arraste um cartão para esta etapa."}
                      </p>
                    </div>
                  ) : null}
                </div>
              </section>
            );
          })}
        </div>
      )}

      {cancelled.length > 0 ? (
        <section className="rounded-2xl border border-carvao-200 bg-white">
          <div className="flex items-center justify-between gap-2 border-b border-carvao-100 px-5 py-4">
            <div className="flex items-center gap-2.5">
              <span className="grid h-8 w-8 place-items-center rounded-lg bg-vinho-50 text-vinho-600">
                <AlertTriangle className="h-4 w-4" />
              </span>
              <div>
                <h2 className="text-sm font-bold text-carvao-950">Pedidos cancelados</h2>
                <p className="text-[11px] text-carvao-400">
                  Histórico recente de cancelamentos
                </p>
              </div>
            </div>
            <Badge variant="outline">{cancelled.length}</Badge>
          </div>

          <div className="grid gap-2.5 p-4 sm:grid-cols-2 xl:grid-cols-3">
            {cancelled.slice(0, 9).map((order) => (
              <button
                key={order.id}
                type="button"
                onClick={() => openDetails(order)}
                className="flex items-center justify-between gap-3 rounded-xl border border-carvao-200 bg-creme/50 px-3.5 py-3 text-left transition hover:border-carvao-300 hover:bg-creme"
              >
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-wide text-carvao-400">
                    #{order.numero} · {formatElapsed(order.criadoEm)}
                  </p>
                  <p className="mt-0.5 truncate text-xs font-semibold text-carvao-900">
                    {order.clienteNome}
                  </p>
                  <p className="text-[10px] text-carvao-400">
                    {order.observacoes || "Cancelado pelo painel"}
                  </p>
                </div>
                <span className="shrink-0 text-xs font-bold text-carvao-500">
                  {formatCurrency(order.total)}
                </span>
              </button>
            ))}
          </div>
        </section>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { step: "1", text: "Cliente finaliza o pedido no checkout." },
          { step: "2", text: "O cartão entra na coluna Pendente." },
          { step: "3", text: "Arraste para Em preparo e depois Saiu para entrega." },
          { step: "4", text: "Ao confirmar a entrega, o cliente vê o status atualizado." },
        ].map((item) => (
          <div key={item.step} className="flex gap-3 rounded-xl border border-carvao-200 bg-white p-3.5">
            <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-carvao-950 text-[11px] font-bold text-creme">
              {item.step}
            </span>
            <p className="text-xs leading-relaxed text-carvao-600">{item.text}</p>
          </div>
        ))}
      </div>

      <OrderDetailsModal
        order={selectedOrder}
        open={Boolean(selectedOrder)}
        busy={Boolean(selectedOrder && busyId === selectedOrder.id)}
        onClose={closeDetails}
        onChangeStatus={(order, status) => void handleMove(order, status)}
      />

      {feedback ? (
        <div
          role="status"
          className={cn(
            "fixed bottom-5 right-5 z-[80] flex max-w-sm items-start gap-2.5 rounded-xl border px-4 py-3 text-xs font-medium shadow-float animate-fade-up",
            feedback.tone === "success"
              ? "border-success-200 bg-success-50 text-success-900"
              : "border-vinho-200 bg-vinho-50 text-vinho-900",
          )}
        >
          {feedback.tone === "success" ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success-600" />
          ) : (
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-vinho-600" />
          )}
          <span className="leading-relaxed">{feedback.message}</span>
        </div>
      ) : null}

      {orders.some((order) => order.status === "saindo") ? (
        <p className="flex items-center justify-center gap-1.5 text-[11px] text-carvao-400">
          <Truck className="h-3.5 w-3.5" />
          Entregas em rota são atualizadas para o cliente em tempo real.
        </p>
      ) : null}
    </div>
  );
}
