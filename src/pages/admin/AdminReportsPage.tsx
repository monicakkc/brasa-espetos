import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  ArrowUpRight,
  BarChart3,
  Download,
  DollarSign,
  Loader2,
  Percent,
  ReceiptText,
  RefreshCw,
  ShoppingBag,
  TrendingUp,
} from "lucide-react";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { Badge } from "@/components/ui/Badge";
import { Button, buttonClasses } from "@/components/ui/Button";
import { useCatalog } from "@/contexts/CatalogContext";
import { CATEGORIES } from "@/data/menu";
import { useAdminOrders } from "@/hooks/useAdminOrders";
import {
  ORDER_STATUS_LABEL,
  PAYMENT_METHOD_LABEL,
  cn,
  formatCurrency,
  formatDate,
} from "@/lib/utils";
import type { OrderStatus, OrderView } from "@/types";

const PERIOD_OPTIONS = [7, 14, 30] as const;
const DELIVERED_WINDOW_MS = 48 * 60 * 60 * 1000;

const STATUS_STRIP: Array<{
  status: OrderStatus;
  label: string;
  dot: string;
  surface: string;
}> = [
  { status: "novo", label: "Pendentes", dot: "bg-mel-500", surface: "bg-mel-50" },
  {
    status: "preparando",
    label: "Em preparo",
    dot: "bg-brasa-600",
    surface: "bg-brasa-50",
  },
  {
    status: "saindo",
    label: "Saiu para entrega",
    dot: "bg-carvao-800",
    surface: "bg-carvao-100",
  },
  {
    status: "entregue",
    label: "Entregues (48h)",
    dot: "bg-success-500",
    surface: "bg-success-50",
  },
];

function startOfDay(date: Date) {
  const copy = new Date(date);
  copy.setHours(0, 0, 0, 0);
  return copy;
}

function dateKey(value: string | Date) {
  const date = typeof value === "string" ? new Date(value) : value;
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

function decimal(value: number) {
  return value.toFixed(2).replace(".", ",");
}

function csvCell(value: string | number | null | undefined) {
  const text = value === null || value === undefined ? "" : String(value);
  return `"${text.replace(/"/g, '""')}"`;
}

function isWithinDeliveredWindow(order: OrderView) {
  if (order.status !== "entregue") return false;
  const timestamp = new Date(
    order.entregueEm ?? order.atualizadoEm ?? order.criadoEm,
  ).getTime();
  return Date.now() - timestamp <= DELIVERED_WINDOW_MS;
}

export function AdminReportsPage() {
  const {
    orders,
    loading,
    refreshing,
    error,
    live,
    updatedAt,
    refresh,
  } = useAdminOrders();
  const { categories, products } = useCatalog();

  const [period, setPeriod] = useState<(typeof PERIOD_OPTIONS)[number]>(7);
  const [metric, setMetric] = useState<"pedidos" | "receita">("pedidos");
  const metricKey = metric === "pedidos" ? "count" : "revenue";

  const catalogCategories = categories.length > 0 ? categories : CATEGORIES;

  const periodStart = useMemo(() => {
    const start = startOfDay(new Date());
    start.setDate(start.getDate() - (period - 1));
    return start;
  }, [period]);

  const periodOrders = useMemo(
    () =>
      orders.filter(
        (order) =>
          new Date(order.criadoEm).getTime() >= periodStart.getTime(),
      ),
    [orders, periodStart],
  );

  const validOrders = useMemo(
    () => periodOrders.filter((order) => order.status !== "cancelado"),
    [periodOrders],
  );

  const revenue = useMemo(
    () => validOrders.reduce((total, order) => total + order.total, 0),
    [validOrders],
  );

  const ticket = validOrders.length > 0 ? revenue / validOrders.length : 0;
  const cancelledCount = periodOrders.length - validOrders.length;
  const cancelRate =
    periodOrders.length > 0 ? (cancelledCount / periodOrders.length) * 100 : 0;

  const buckets = useMemo(() => {
    const days = Array.from({ length: period }, (_, index) => {
      const date = new Date(periodStart);
      date.setDate(date.getDate() + index);
      return {
        date,
        key: dateKey(date),
        count: 0,
        revenue: 0,
      };
    });
    const byKey = new Map(days.map((day) => [day.key, day]));

    for (const order of periodOrders) {
      const bucket = byKey.get(dateKey(order.criadoEm));
      if (!bucket) continue;
      bucket.count += 1;
      if (order.status !== "cancelado") bucket.revenue += order.total;
    }

    return days;
  }, [period, periodOrders, periodStart]);

  const maxMetric = Math.max(1, ...buckets.map((bucket) => bucket[metricKey]));

  const topProducts = useMemo(() => {
    const aggregated = new Map<string, { nome: string; quantity: number; revenue: number }>();
    for (const order of validOrders) {
      for (const item of order.itens) {
        const current = aggregated.get(item.nomeProduto) ?? {
          nome: item.nomeProduto,
          quantity: 0,
          revenue: 0,
        };
        current.quantity += item.quantidade;
        current.revenue += item.total;
        aggregated.set(item.nomeProduto, current);
      }
    }
    return [...aggregated.values()]
      .sort((a, b) => b.quantity - a.quantity)
      .slice(0, 5);
  }, [validOrders]);

  const categoryStats = useMemo(() => {
    const byProductName = new Map(
      products.map((product) => [product.nome.toLowerCase(), product.categoria]),
    );
    const quantities = new Map<string, number>();
    let totalItems = 0;

    for (const order of validOrders) {
      for (const item of order.itens) {
        const slug = byProductName.get(item.nomeProduto.toLowerCase()) ?? "outros";
        quantities.set(slug, (quantities.get(slug) ?? 0) + item.quantidade);
        totalItems += item.quantidade;
      }
    }

    return catalogCategories.map((category) => {
      const quantity = quantities.get(category.slug) ?? 0;
      return {
        ...category,
        quantity,
        percent: totalItems > 0 ? (quantity / totalItems) * 100 : 0,
      };
    });
  }, [validOrders, products, catalogCategories]);

  const boardCounts = useMemo(() => {
    const counts: Record<OrderStatus, number> = {
      novo: 0,
      preparando: 0,
      saindo: 0,
      entregue: 0,
      cancelado: 0,
    };
    for (const order of orders) {
      if (order.status === "entregue") {
        if (isWithinDeliveredWindow(order)) counts.entregue += 1;
      } else {
        counts[order.status] += 1;
      }
    }
    return counts;
  }, [orders]);

  const updatedLabel = updatedAt
    ? new Intl.DateTimeFormat("pt-BR", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      }).format(updatedAt)
    : "—";

  const handleExport = () => {
    const header = [
      "Pedido",
      "Data",
      "Hora",
      "Cliente",
      "WhatsApp",
      "Status",
      "Tipo",
      "Pagamento",
      "Itens",
      "Subtotal",
      "Taxa de entrega",
      "Total",
      "Observacoes",
    ];

    const rows = periodOrders.map((order) => {
      const created = new Date(order.criadoEm);
      return [
        `#${order.numero}`,
        created.toLocaleDateString("pt-BR"),
        created.toLocaleTimeString("pt-BR", {
          hour: "2-digit",
          minute: "2-digit",
        }),
        order.clienteNome,
        order.clienteWhatsapp,
        ORDER_STATUS_LABEL[order.status],
        order.tipo === "delivery" ? "Delivery" : "Retirada",
        PAYMENT_METHOD_LABEL[order.formaPagamento],
        order.itens
          .map((item) => `${item.quantidade}x ${item.nomeProduto}`)
          .join(" | "),
        decimal(order.subtotal),
        decimal(order.taxaEntrega),
        decimal(order.total),
        order.observacoes,
      ];
    });

    const summary = [
      [],
      ["Resumo do periodo"],
      ["Pedidos", periodOrders.length],
      ["Receita bruta", decimal(revenue)],
      ["Ticket medio", decimal(ticket)],
      ["Cancelados", cancelledCount],
    ];

    const csv = [header, ...rows, ...summary]
      .map((row) => row.map((cell) => csvCell(cell)).join(";"))
      .join("\r\n");

    const blob = new Blob([`\uFEFF${csv}`], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `brasa-corte-relatorio-${dateKey(new Date())}.csv`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  };

  const cards = [
    {
      label: "Pedidos no período",
      value: String(periodOrders.length),
      hint: `${(periodOrders.length / period).toFixed(1).replace(".", ",")} por dia em média`,
      icon: ShoppingBag,
      accent: "bg-mel-50 text-mel-700",
    },
    {
      label: "Receita bruta",
      value: formatCurrency(revenue),
      hint: "Pedidos não cancelados",
      icon: DollarSign,
      accent: "bg-success-50 text-success-600",
    },
    {
      label: "Ticket médio",
      value: formatCurrency(ticket),
      hint: `${validOrders.length} pedidos válidos`,
      icon: TrendingUp,
      accent: "bg-brasa-100 text-brasa-700",
    },
    {
      label: "Cancelamentos",
      value: `${cancelRate.toFixed(1).replace(".", ",")}%`,
      hint: `${cancelledCount} de ${periodOrders.length} pedidos`,
      icon: Percent,
      accent: "bg-brasa-50 text-brasa-600",
    },
  ];

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Métricas"
        title="Relatórios de vendas"
        description="Pedidos por dia, receita bruta, ticket médio e o status atual do Kanban — tudo atualizado em tempo real."
        action={
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 rounded-lg border border-carvao-200 bg-white p-0.5">
              {PERIOD_OPTIONS.map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setPeriod(option)}
                  className={cn(
                    "h-8 rounded-md px-2.5 text-[11px] font-semibold transition",
                    period === option
                      ? "bg-mel-100 text-brasa-900"
                      : "text-carvao-500 hover:bg-carvao-100 hover:text-carvao-900",
                  )}
                >
                  {option} dias
                </button>
              ))}
            </div>
            <Button
              size="sm"
              onClick={handleExport}
              disabled={periodOrders.length === 0}
              title="Exportar os pedidos do período para CSV (compatível com Excel)"
            >
              <Download className="h-3.5 w-3.5" />
              Exportar CSV
            </Button>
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

      {error ? (
        <div className="flex items-start gap-2.5 rounded-xl border border-vinho-200 bg-vinho-50 px-4 py-3 text-xs text-vinho-800">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => (
          <div key={card.label} className="rounded-2xl border border-carvao-200 bg-white p-5">
            <span className={`grid h-10 w-10 place-items-center rounded-xl ${card.accent}`}>
              <card.icon className="h-5 w-5" strokeWidth={1.9} />
            </span>
            <p className="mt-4 font-display text-2xl font-extrabold tracking-tight text-carvao-950">
              {card.value}
            </p>
            <p className="mt-1 text-xs font-semibold text-carvao-600">{card.label}</p>
            <p className="mt-0.5 text-[11px] text-carvao-400">{card.hint}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.4fr_0.6fr]">
        <section className="rounded-2xl border border-carvao-200 bg-white">
          <div className="flex flex-col gap-3 border-b border-carvao-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2.5">
              <span className="grid h-8 w-8 place-items-center rounded-lg bg-carvao-100 text-carvao-700">
                <BarChart3 className="h-4 w-4" />
              </span>
              <div>
                <h2 className="text-sm font-bold text-carvao-950">
                  {metric === "pedidos" ? "Pedidos por dia" : "Receita por dia"}
                </h2>
                <p className="text-[11px] text-carvao-400">
                  Últimos {period} dias ·{" "}
                  {metric === "pedidos"
                    ? `${periodOrders.length} pedidos`
                    : formatCurrency(revenue)}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 rounded-lg bg-creme p-0.5">
              {(
                [
                  { id: "pedidos", label: "Pedidos" },
                  { id: "receita", label: "Receita" },
                ] as const
              ).map((option) => (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => setMetric(option.id)}
                  className={cn(
                    "h-7 rounded-md px-2.5 text-[11px] font-semibold transition",
                    metric === option.id
                      ? "bg-white text-carvao-950 shadow-sm"
                      : "text-carvao-500 hover:text-carvao-900",
                  )}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          <div className="relative px-5 pb-5 pt-6">
            <div className="pointer-events-none absolute inset-x-5 top-6 bottom-12 flex flex-col justify-between">
              {[0, 1, 2, 3].map((line) => (
                <div key={line} className="border-t border-dashed border-carvao-100" />
              ))}
            </div>

            {loading ? (
              <div className="flex h-56 items-center justify-center">
                <Loader2 className="h-6 w-6 animate-spin text-brasa-500" />
              </div>
            ) : (
              <div className="relative flex h-56 items-end gap-1 sm:gap-1.5">
                {buckets.map((bucket, index) => {
                  const value = bucket[metricKey];
                  const percent = (value / maxMetric) * 100;
                  const isToday = bucket.key === dateKey(new Date());
                  const showValue = period <= 14 && value > 0;
                  const dayLabel =
                    period === 7
                      ? new Intl.DateTimeFormat("pt-BR", {
                          weekday: "short",
                        })
                          .format(bucket.date)
                          .replace(".", "")
                      : new Intl.DateTimeFormat("pt-BR", {
                          day: "2-digit",
                          month: "2-digit",
                        }).format(bucket.date);

                  return (
                    <div
                      key={bucket.key}
                      className="group flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1"
                      title={`${formatDate(bucket.date.toISOString())}: ${bucket.count} pedidos · ${formatCurrency(bucket.revenue)}`}
                    >
                      <span
                        className={cn(
                          "truncate text-[9px] font-semibold",
                          showValue ? "text-carvao-500" : "text-transparent",
                        )}
                      >
                        {metric === "receita"
                          ? formatCurrency(value)
                          : value}
                      </span>
                      <div className="relative flex w-full flex-1 items-end">
                        <div
                          className={cn(
                            "w-full rounded-t-md transition-all",
                            value === 0
                              ? "bg-carvao-100"
                              : isToday
                                ? "bg-mel-400"
                                : "bg-brasa-500 group-hover:bg-brasa-600",
                          )}
                          style={{
                            height: `${Math.max(value > 0 ? percent : 0, value > 0 ? 4 : 1.5)}%`,
                          }}
                        />
                      </div>
                      <span
                        className={cn(
                          "h-4 truncate text-[9px]",
                          isToday ? "font-bold text-mel-800" : "text-carvao-400",
                          period === 30 && index % 5 !== 0 && "opacity-0",
                        )}
                      >
                        {dayLabel}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}

            {!loading && periodOrders.length === 0 ? (
              <div className="relative mt-3 rounded-xl border border-dashed border-carvao-200 bg-creme/60 px-4 py-3 text-center">
                <p className="text-xs font-medium text-carvao-500">
                  Nenhum pedido nos últimos {period} dias.{" "}
                  <Link to="/admin/pedidos" className="font-semibold text-brasa-700 underline-offset-2 hover:underline">
                    Abra o Kanban
                  </Link>{" "}
                  para gerar uma amostra no modo demonstração.
                </p>
              </div>
            ) : null}
          </div>
        </section>

        <section className="rounded-2xl border border-carvao-200 bg-white">
          <div className="flex items-center gap-2.5 border-b border-carvao-100 px-5 py-4">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-carvao-100 text-carvao-700">
              <ReceiptText className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-sm font-bold text-carvao-950">Por categoria</h2>
              <p className="text-[11px] text-carvao-400">Participação nas vendas</p>
            </div>
          </div>

          <div className="space-y-4 px-5 py-5">
            {categoryStats.map((category) => (
              <div key={category.slug}>
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-medium text-carvao-600">
                    {category.emoji} {category.label}
                  </span>
                  <span className="text-carvao-400">
                    {category.percent.toFixed(0)}%
                  </span>
                </div>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-carvao-100">
                  <div
                    className="h-full rounded-full bg-brasa-500 transition-all"
                    style={{ width: `${category.percent}%` }}
                  />
                </div>
              </div>
            ))}

            {validOrders.length === 0 ? (
              <p className="rounded-xl bg-creme px-3.5 py-3 text-[11px] leading-relaxed text-carvao-500">
                As categorias serão preenchidas conforme os pedidos forem registrados.
              </p>
            ) : null}
          </div>
        </section>
      </div>

      <section className="rounded-2xl border border-carvao-200 bg-white">
        <div className="flex flex-col gap-2 border-b border-carvao-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2.5">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-carvao-100 text-carvao-700">
              <BarChart3 className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-sm font-bold text-carvao-950">Kanban em tempo real</h2>
              <p className="text-[11px] text-carvao-400">
                {live ? "Atualização automática ativa" : "Atualização manual"} · última
                sincronização às {updatedLabel}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant={live ? "success" : "outline"} className="gap-1.5 normal-case">
              <span
                className={cn(
                  "h-1.5 w-1.5 rounded-full",
                  live ? "animate-pulse bg-success-500" : "bg-carvao-300",
                )}
              />
              {live ? "Ao vivo" : "Manual"}
            </Badge>
            <Link
              to="/admin/pedidos"
              className={buttonClasses({ variant: "outline", size: "sm" })}
            >
              Abrir Kanban
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        <div className="grid gap-3 p-5 sm:grid-cols-2 xl:grid-cols-4">
          {STATUS_STRIP.map((item) => (
            <Link
              key={item.status}
              to="/admin/pedidos"
              className="group rounded-xl border border-carvao-200 bg-creme/40 p-4 transition hover:border-brasa-300 hover:bg-brasa-50"
            >
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-[11px] font-semibold text-carvao-600">
                  <span className={`h-2 w-2 rounded-full ${item.dot}`} />
                  {item.label}
                </span>
                <ArrowUpRight className="h-3.5 w-3.5 text-carvao-300 transition group-hover:text-brasa-600" />
              </div>
              <p className="mt-2 font-display text-2xl font-extrabold text-carvao-950">
                {boardCounts[item.status]}
              </p>
              <p className="mt-0.5 text-[10px] text-carvao-400">
                {ORDER_STATUS_LABEL[item.status]}
              </p>
            </Link>
          ))}
        </div>
      </section>

      <section className="rounded-2xl border border-carvao-200 bg-white">
        <div className="flex items-center justify-between border-b border-carvao-100 px-5 py-4">
          <div>
            <h2 className="text-sm font-bold text-carvao-950">Produtos mais vendidos</h2>
            <p className="text-[11px] text-carvao-400">
              Ranking por quantidade no período selecionado
            </p>
          </div>
          <Badge variant="outline">{topProducts.length} produtos</Badge>
        </div>

        {topProducts.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] text-left text-sm">
              <thead>
                <tr className="border-b border-carvao-100 text-[10px] font-bold uppercase tracking-wide text-carvao-400">
                  <th className="px-5 py-2.5">#</th>
                  <th className="px-3 py-2.5">Produto</th>
                  <th className="px-3 py-2.5 text-right">Qtd.</th>
                  <th className="px-3 py-2.5 text-right">Receita</th>
                  <th className="px-5 py-2.5">Participação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-carvao-100">
                {topProducts.map((product, index) => {
                  const max = topProducts[0]?.quantity ?? 1;
                  return (
                    <tr key={product.nome} className="text-xs">
                      <td className="px-5 py-3 font-bold text-carvao-400">
                        {index + 1}
                      </td>
                      <td className="px-3 py-3 font-semibold text-carvao-900">
                        {product.nome}
                      </td>
                      <td className="px-3 py-3 text-right font-semibold text-carvao-700">
                        {product.quantity}
                      </td>
                      <td className="px-3 py-3 text-right font-semibold text-carvao-700">
                        {formatCurrency(product.revenue)}
                      </td>
                      <td className="px-5 py-3">
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-carvao-100">
                          <div
                            className="h-full rounded-full bg-brasa-500"
                            style={{ width: `${(product.quantity / max) * 100}%` }}
                          />
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
            <div className="grid h-14 w-14 place-items-center rounded-2xl bg-creme text-2xl">
              📊
            </div>
            <p className="mt-4 text-sm font-semibold text-carvao-900">
              Relatórios aguardando o primeiro pedido
            </p>
            <p className="mt-1 max-w-md text-xs leading-relaxed text-carvao-500">
              Quando os pedidos forem registrados, este painel mostra os campeões de venda,
              o ticket médio e a evolução diária.
            </p>
            <Link
              to="/admin/pedidos"
              className="mt-5 text-xs font-semibold text-brasa-700 underline-offset-2 hover:underline"
            >
              Ir para o Kanban de pedidos
            </Link>
          </div>
        )}
      </section>
    </div>
  );
}
