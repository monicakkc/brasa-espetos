import { useMemo } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  ClipboardList,
  Clock,
  DollarSign,
  Flame,
  Loader2,
  MessageCircle,
  Plus,
  ReceiptText,
  RefreshCw,
  Settings,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  UtensilsCrossed,
} from "lucide-react";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { Badge } from "@/components/ui/Badge";
import { Button, buttonClasses } from "@/components/ui/Button";
import { useAdminOrders } from "@/hooks/useAdminOrders";
import { useAuth } from "@/contexts/AuthContext";
import {
  ORDER_STATUS_LABEL,
  cn,
  firstName,
  formatCurrency,
  formatElapsed,
  orderStatusBadgeVariant,
} from "@/lib/utils";

const setupItems = [
  { label: "Autenticação de usuários", status: "done" },
  { label: "Perfis admin e cliente", status: "done" },
  { label: "Banco de dados, RLS e triggers", status: "done" },
  { label: "Cadastro completo de clientes", status: "done" },
  { label: "Editor do cardápio", status: "done" },
  { label: "Upload de fotos dos produtos", status: "done" },
  { label: "Carrinho personalizado e checkout", status: "done" },
  { label: "Kanban de pedidos e tempo real", status: "done" },
  { label: "Dashboard de métricas e relatórios", status: "done" },
  { label: "Integração com WhatsApp (simulada)", status: "done" },
  { label: "WhatsApp Cloud API real (produção)", status: "planned" },
];

const quickActions = [
  {
    to: "/admin/produtos",
    title: "Editar cardápio",
    description: "Produtos, preços e disponibilidade.",
    icon: UtensilsCrossed,
  },
  {
    to: "/admin/pedidos",
    title: "Acompanhar pedidos",
    description: "Do recebimento até a entrega.",
    icon: ClipboardList,
  },
  {
    to: "/admin/relatorios",
    title: "Ver relatórios",
    description: "Vendas, ticket médio e desempenho.",
    icon: BarChart3,
  },
  {
    to: "/admin/whatsapp",
    title: "Simulador WhatsApp",
    description: "Notificações de status para o cliente.",
    icon: MessageCircle,
  },
  {
    to: "/admin/configuracoes",
    title: "Configurações",
    description: "Conta, integrações e segurança.",
    icon: Settings,
  },
];

function sameDay(value: string, reference: Date) {
  const date = new Date(value);
  return (
    date.getFullYear() === reference.getFullYear() &&
    date.getMonth() === reference.getMonth() &&
    date.getDate() === reference.getDate()
  );
}

export function AdminDashboardPage() {
  const { user, mode } = useAuth();
  const {
    orders,
    loading,
    refreshing,
    error,
    live,
    updatedAt,
    refresh,
  } = useAdminOrders();

  const today = new Intl.DateTimeFormat("pt-BR", {
    weekday: "long",
    day: "2-digit",
    month: "long",
  }).format(new Date());
  const todayLabel = today.charAt(0).toUpperCase() + today.slice(1);

  const summary = useMemo(() => {
    const now = new Date();
    const todayOrders = orders.filter((order) => sameDay(order.criadoEm, now));
    const validToday = todayOrders.filter(
      (order) => order.status !== "cancelado",
    );
    const inProgress = orders.filter(
      (order) =>
        order.status === "novo" ||
        order.status === "preparando" ||
        order.status === "saindo",
    ).length;
    const revenue = validToday.reduce((total, order) => total + order.total, 0);

    return {
      todayOrders,
      todayCount: todayOrders.length,
      inProgress,
      revenue,
      ticket: validToday.length > 0 ? revenue / validToday.length : 0,
      validToday: validToday.length,
    };
  }, [orders]);

  const metrics = [
    {
      label: "Pedidos hoje",
      value: String(summary.todayCount),
      hint:
        summary.todayCount === 0
          ? "Aguardando o primeiro pedido"
          : `${summary.validToday} pedidos válidos`,
      icon: ClipboardList,
      accent: "bg-mel-50 text-mel-700",
    },
    {
      label: "Em andamento",
      value: String(summary.inProgress),
      hint: "Novos, em preparo ou em rota",
      icon: Clock,
      accent: "bg-brasa-50 text-brasa-600",
    },
    {
      label: "Faturamento do dia",
      value: formatCurrency(summary.revenue),
      hint: "Pedidos não cancelados hoje",
      icon: DollarSign,
      accent: "bg-success-50 text-success-600",
    },
    {
      label: "Ticket médio",
      value: formatCurrency(summary.ticket),
      hint: "Média dos pedidos de hoje",
      icon: TrendingUp,
      accent: "bg-brasa-100 text-brasa-700",
    },
  ];

  const recentOrders = orders.slice(0, 5);

  const updatedLabel = updatedAt
    ? new Intl.DateTimeFormat("pt-BR", {
        hour: "2-digit",
        minute: "2-digit",
      }).format(updatedAt)
    : "—";

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow={todayLabel}
        title={`Olá, ${firstName(user?.nome ?? "administrador")}.`}
        description="Aqui está a visão geral da operação, atualizada em tempo real conforme os pedidos chegam e avançam no Kanban."
        action={
          <div className="flex items-center gap-2">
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
            <Link to="/admin/produtos" className={buttonClasses({ size: "sm" })}>
              <Plus className="h-4 w-4" />
              Gerenciar cardápio
            </Link>
          </div>
        }
      />

      {mode === "demo" ? (
        <div className="flex flex-col gap-3 rounded-2xl border border-mel-200 bg-mel-50 px-4 py-3.5 sm:flex-row sm:items-center">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-mel-100 text-mel-700">
            <Sparkles className="h-4 w-4" />
          </span>
          <div className="flex-1">
            <p className="text-sm font-semibold text-mel-900">Você está no modo demonstração</p>
            <p className="mt-0.5 text-xs leading-relaxed text-mel-800/85">
              Os dados ficam salvos somente neste navegador. Conecte o Supabase pelas
              variáveis de ambiente para persistir tudo no banco.
            </p>
          </div>
          <Link
            to="/admin/configuracoes"
            className="shrink-0 text-xs font-bold text-mel-900 underline-offset-2 hover:underline"
          >
            Ver configuração
          </Link>
        </div>
      ) : null}

      {error ? (
        <div className="flex items-start gap-2.5 rounded-xl border border-vinho-200 bg-vinho-50 px-4 py-3 text-xs text-vinho-800">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {metrics.map((metric) => (
          <div
            key={metric.label}
            className="rounded-2xl border border-carvao-200 bg-white p-5 shadow-[0_1px_2px_rgba(20,16,13,0.03)]"
          >
            <div className="flex items-start justify-between">
              <span className={`grid h-10 w-10 place-items-center rounded-xl ${metric.accent}`}>
                <metric.icon className="h-5 w-5" strokeWidth={1.9} />
              </span>
              <Badge variant="outline" className="text-[9px]">
                Hoje
              </Badge>
            </div>
            <p className="mt-4 font-display text-[26px] font-extrabold leading-none tracking-tight text-carvao-950">
              {loading ? <span className="text-carvao-300">···</span> : metric.value}
            </p>
            <p className="mt-1.5 text-xs font-semibold text-carvao-600">{metric.label}</p>
            <p className="mt-0.5 text-[11px] text-carvao-400">{metric.hint}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.25fr_0.75fr]">
        <section className="rounded-2xl border border-carvao-200 bg-white">
          <div className="flex items-center justify-between border-b border-carvao-100 px-5 py-4">
            <div className="flex items-center gap-2.5">
              <span className="grid h-8 w-8 place-items-center rounded-lg bg-carvao-100 text-carvao-700">
                <ReceiptText className="h-4 w-4" />
              </span>
              <div>
                <h2 className="text-sm font-bold text-carvao-950">Pedidos recentes</h2>
                <p className="text-[11px] text-carvao-400">
                  {live ? `Atualizado às ${updatedLabel}` : "Últimos pedidos recebidos"}
                </p>
              </div>
            </div>
            <Badge variant="outline">
              {orders.length} {orders.length === 1 ? "pedido" : "pedidos"}
            </Badge>
          </div>

          {loading ? (
            <div className="flex items-center justify-center px-6 py-14">
              <Loader2 className="h-6 w-6 animate-spin text-brasa-500" />
            </div>
          ) : recentOrders.length > 0 ? (
            <ul className="divide-y divide-carvao-100 px-5">
              {recentOrders.map((order) => (
                <li key={order.id}>
                  <Link
                    to={`/admin/pedidos?pedido=${order.id}`}
                    className="group flex items-center gap-3 py-3.5 transition hover:bg-creme/50"
                  >
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brasa-50 text-brasa-700">
                      <ReceiptText className="h-4 w-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-carvao-950">
                          #{order.numero} · {order.clienteNome}
                        </span>
                        <Badge
                          variant={orderStatusBadgeVariant(order.status)}
                          className="normal-case"
                        >
                          {ORDER_STATUS_LABEL[order.status]}
                        </Badge>
                      </span>
                      <span className="mt-0.5 block text-[11px] text-carvao-400">
                        {formatElapsed(order.criadoEm) === "agora"
                          ? "agora mesmo"
                          : `há ${formatElapsed(order.criadoEm)}`}{" "}
                        ·{" "}
                        {order.itens.reduce((total, item) => total + item.quantidade, 0)}{" "}
                        itens · {formatCurrency(order.total)}
                      </span>
                    </span>
                    <ArrowRight className="h-4 w-4 shrink-0 text-carvao-300 transition group-hover:text-brasa-600" />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
              <div className="grid h-14 w-14 place-items-center rounded-2xl bg-creme text-2xl">
                🍢
              </div>
              <p className="mt-4 text-sm font-semibold text-carvao-900">
                Nenhum pedido por enquanto
              </p>
              <p className="mt-1 max-w-sm text-xs leading-relaxed text-carvao-500">
                Quando um cliente finalizar um pedido, ele aparecerá aqui e no Kanban de
                acompanhamento automaticamente.
              </p>
              <Link
                to="/admin/pedidos"
                className={buttonClasses({ variant: "outline", size: "sm", className: "mt-5" })}
              >
                Abrir Kanban de pedidos
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          )}

          {recentOrders.length > 0 ? (
            <div className="border-t border-carvao-100 px-5 py-3">
              <Link
                to="/admin/pedidos"
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-brasa-700 underline-offset-2 hover:underline"
              >
                Ver todos no Kanban
                <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
          ) : null}
        </section>

        <section className="rounded-2xl border border-carvao-200 bg-white">
          <div className="flex items-center gap-2.5 border-b border-carvao-100 px-5 py-4">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-carvao-100 text-carvao-700">
              <ShieldCheck className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-sm font-bold text-carvao-950">Configuração do sistema</h2>
              <p className="text-[11px] text-carvao-400">Estrutura da base</p>
            </div>
          </div>

          <ul className="px-5 py-2">
            {setupItems.map((item) => (
              <li
                key={item.label}
                className="flex items-center justify-between gap-3 border-b border-carvao-100 py-3 last:border-0"
              >
                <span className="text-xs font-medium text-carvao-700">{item.label}</span>
                {item.status === "done" ? (
                  <Badge variant="success" className="shrink-0 gap-1 normal-case">
                    <CheckCircle2 className="h-3 w-3" />
                    Pronto
                  </Badge>
                ) : (
                  <Badge variant="outline" className="shrink-0 normal-case">
                    Planejado
                  </Badge>
                )}
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className="rounded-2xl border border-carvao-200 bg-white p-5">
        <div className="flex items-center gap-2">
          <Flame className="h-4 w-4 text-brasa-500" />
          <h2 className="font-display text-base font-bold text-carvao-950">Ações rápidas</h2>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
          {quickActions.map((action) => (
            <Link
              key={action.to}
              to={action.to}
              className="group flex items-start gap-3 rounded-xl border border-carvao-200 bg-creme/60 p-4 transition hover:border-brasa-300 hover:bg-brasa-50"
            >
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-white text-carvao-700 shadow-sm group-hover:text-brasa-700">
                <action.icon className="h-4 w-4" />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-semibold text-carvao-950">
                  {action.title}
                </span>
                <span className="mt-0.5 block text-[11px] leading-snug text-carvao-500">
                  {action.description}
                </span>
              </span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
