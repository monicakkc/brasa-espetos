import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCheck,
  ChefHat,
  Loader2,
  MessageCircle,
  MoreVertical,
  Phone,
  Send,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Trash2,
  Truck,
  Video,
  XCircle,
} from "lucide-react";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { Badge } from "@/components/ui/Badge";
import { Button, buttonClasses } from "@/components/ui/Button";
import { useAdminOrders } from "@/hooks/useAdminOrders";
import {
  clearWhatsAppMessages,
  fetchWhatsAppMessages,
  sendWhatsAppOrderStatus,
  subscribeToWhatsAppMessages,
} from "@/lib/whatsapp";
import {
  ORDER_STATUS_LABEL,
  cn,
  firstName,
  formatCurrency,
  maskPhone,
  orderStatusBadgeVariant,
} from "@/lib/utils";
import type { OrderStatus, OrderView, WhatsAppMessage } from "@/types";

interface Feedback {
  tone: "success" | "error";
  message: string;
}

const TRIGGERS: Array<{
  status: OrderStatus;
  label: string;
  description: string;
  icon: typeof ChefHat;
  className: string;
}> = [
  {
    status: "preparando",
    label: "Preparo iniciado",
    description: "Avisa que o pedido entrou na brasa.",
    icon: ChefHat,
    className: "border-mel-200 bg-mel-50 text-mel-900 hover:bg-mel-100",
  },
  {
    status: "saindo",
    label: "Saiu para entrega",
    description: "Informa que o pedido está a caminho.",
    icon: Truck,
    className: "border-brasa-200 bg-brasa-50 text-brasa-800 hover:bg-brasa-100",
  },
  {
    status: "entregue",
    label: "Pedido entregue",
    description: "Agradece e fecha a conversa.",
    icon: CheckCheck,
    className: "border-success-200 bg-success-50 text-success-800 hover:bg-success-100",
  },
  {
    status: "cancelado",
    label: "Pedido cancelado",
    description: "Avisa o cancelamento com acolhimento.",
    icon: XCircle,
    className: "border-vinho-200 bg-vinho-50 text-vinho-800 hover:bg-vinho-100",
  },
];

function timeLabel(value: string) {
  return new Intl.DateTimeFormat("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

function dayLabel(value: string) {
  const date = new Date(value);
  const today = new Date();
  const sameDay =
    date.getFullYear() === today.getFullYear() &&
    date.getMonth() === today.getMonth() &&
    date.getDate() === today.getDate();
  if (sameDay) return "Hoje";
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
  }).format(date);
}

/** Renderiza o formato *negrito* do WhatsApp sem interpretar HTML. */
function WhatsAppRichText({ text }: { text: string }) {
  const parts = text.split(/(\*[^*]+\*)/g);
  return (
    <>
      {parts.map((part, index) =>
        part.startsWith("*") && part.endsWith("*") && part.length > 2 ? (
          <strong key={index} className="font-semibold">
            {part.slice(1, -1)}
          </strong>
        ) : (
          <span key={index}>{part}</span>
        ),
      )}
    </>
  );
}

interface PhoneChatProps {
  order: OrderView | null;
  messages: WhatsAppMessage[];
  loading: boolean;
}

function PhoneChat({ order, messages, loading }: PhoneChatProps) {
  const chatRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const element = chatRef.current;
    if (element) element.scrollTop = element.scrollHeight;
  }, [messages.length, order?.id]);

  return (
    <div className="mx-auto w-full max-w-[370px]">
      <div className="overflow-hidden rounded-[2.4rem] border-[10px] border-carvao-950 bg-[#0b141a] shadow-float">
        <div className="flex items-center gap-2.5 bg-[#075e54] px-3 py-3 text-white">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white/15 text-lg">
            🍢
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">Brasa &amp; Corte</p>
            <p className="text-[10px] text-success-100/80">
              {order ? `Pedido #${order.numero} · conta comercial` : "conta comercial"}
            </p>
          </div>
          <Video className="h-4 w-4 text-white/80" />
          <Phone className="h-4 w-4 text-white/80" />
          <MoreVertical className="h-4 w-4 text-white/80" />
        </div>

        <div
          ref={chatRef}
          className="relative h-[440px] overflow-y-auto bg-[#efeae2] px-3 py-3"
          style={{
            backgroundImage:
              "radial-gradient(rgba(11,20,26,0.035) 1px, transparent 1px)",
            backgroundSize: "18px 18px",
          }}
        >
          {loading ? (
            <div className="flex h-full items-center justify-center">
              <Loader2 className="h-6 w-6 animate-spin text-[#075e54]" />
            </div>
          ) : !order ? (
            <div className="flex h-full flex-col items-center justify-center px-6 text-center">
              <span className="grid h-14 w-14 place-items-center rounded-full bg-white/70 text-2xl shadow-sm">
                💬
              </span>
              <p className="mt-3 text-sm font-semibold text-[#111b21]">
                Escolha um pedido
              </p>
              <p className="mt-1 text-[11px] leading-relaxed text-[#667781]">
                Ao lado você seleciona a conversa e dispara as mensagens de status.
              </p>
            </div>
          ) : messages.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center px-6 text-center">
              <span className="grid h-14 w-14 place-items-center rounded-full bg-white/70 text-2xl shadow-sm">
                🔔
              </span>
              <p className="mt-3 text-sm font-semibold text-[#111b21]">
                Nenhuma mensagem ainda
              </p>
              <p className="mt-1 text-[11px] leading-relaxed text-[#667781]">
                Mova o pedido no Kanban ou use os botões de simulação para o cliente
                receber a primeira notificação.
              </p>
            </div>
          ) : (
            <>
              <div className="mb-3 flex justify-center">
                <span className="rounded-md bg-white/80 px-2.5 py-1 text-[9px] font-semibold uppercase tracking-wide text-[#667781] shadow-sm">
                  {dayLabel(messages[0].createdAt)}
                </span>
              </div>

              {messages.map((message) => (
                <div key={message.id} className="mb-2 flex justify-start">
                  <div className="max-w-[86%] rounded-lg rounded-tl-none bg-white px-2.5 py-2 shadow-sm">
                    <p className="whitespace-pre-line text-[12px] leading-relaxed text-[#111b21]">
                      <WhatsAppRichText text={message.body} />
                    </p>
                    <div className="mt-1 flex items-center justify-end gap-1 text-[9px] text-[#667781]">
                      {timeLabel(message.createdAt)}
                      <CheckCheck className="h-3.5 w-3.5 text-[#53bdeb]" />
                    </div>
                  </div>
                </div>
              ))}
            </>
          )}
        </div>

        <div className="flex items-center gap-2 bg-[#f0f2f5] px-2.5 py-2.5">
          <div className="flex h-9 flex-1 items-center rounded-full bg-white px-3 text-[11px] text-[#8696a0]">
            Mensagens automáticas — simulação
          </div>
          <span className="grid h-9 w-9 place-items-center rounded-full bg-[#00a884] text-white">
            <Send className="h-4 w-4" />
          </span>
        </div>
      </div>

      <p className="mt-3 flex items-center justify-center gap-1.5 text-center text-[10px] text-carvao-400">
        <ShieldCheck className="h-3.5 w-3.5 text-success-600" />
        Nenhuma mensagem real é enviada. Tudo fica neste navegador.
      </p>
    </div>
  );
}

export function AdminWhatsAppPage() {
  const { orders, loading } = useAdminOrders();
  const [messages, setMessages] = useState<WhatsAppMessage[]>(() =>
    fetchWhatsAppMessages(),
  );
  const [searchParams, setSearchParams] = useSearchParams();
  const param = searchParams.get("pedido");
  const [selectedId, setSelectedId] = useState<string | null>(param);
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  useEffect(() => {
    const refresh = () => setMessages(fetchWhatsAppMessages());
    refresh();
    return subscribeToWhatsAppMessages(refresh);
  }, []);

  useEffect(() => {
    if (param) setSelectedId(param);
  }, [param]);

  const effectiveId =
    selectedId && orders.some((order) => order.id === selectedId)
      ? selectedId
      : null;

  useEffect(() => {
    if (loading || effectiveId || orders.length === 0) return;
    const withMessages = orders.find((order) =>
      messages.some((message) => message.orderId === order.id),
    );
    const active = orders.find(
      (order) =>
        order.status === "novo" ||
        order.status === "preparando" ||
        order.status === "saindo",
    );
    const next = withMessages ?? active ?? orders[0];
    if (next) setSelectedId(next.id);
  }, [loading, effectiveId, orders, messages]);

  useEffect(() => {
    if (!feedback) return;
    const timer = window.setTimeout(() => setFeedback(null), 4200);
    return () => window.clearTimeout(timer);
  }, [feedback]);

  const selectedOrder =
    orders.find((order) => order.id === effectiveId) ?? null;

  const conversation = useMemo(
    () =>
      effectiveId
        ? messages
            .filter((message) => message.orderId === effectiveId)
            .sort(
              (a, b) =>
                new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
            )
        : [],
    [messages, effectiveId],
  );

  const conversations = useMemo(
    () =>
      orders
        .map((order) => ({
          order,
          count: messages.filter((message) => message.orderId === order.id).length,
        }))
        .sort((a, b) => {
          if (a.count !== b.count) return b.count - a.count;
          return new Date(b.order.criadoEm).getTime() - new Date(a.order.criadoEm).getTime();
        })
        .slice(0, 8),
    [orders, messages],
  );

  const selectOrder = (orderId: string) => {
    setSelectedId(orderId);
    const next = new URLSearchParams(searchParams);
    next.set("pedido", orderId);
    setSearchParams(next, { replace: true });
  };

  const handleSend = (status: OrderStatus) => {
    if (!selectedOrder) {
      setFeedback({
        tone: "error",
        message: "Selecione um pedido antes de disparar a notificação.",
      });
      return;
    }

    const message = sendWhatsAppOrderStatus(selectedOrder, status);
    setMessages(fetchWhatsAppMessages());

    if (!message) {
      setFeedback({
        tone: "error",
        message: "Este status não possui modelo de mensagem.",
      });
      return;
    }

    setFeedback({
      tone: "success",
      message: `Mensagem de “${ORDER_STATUS_LABEL[status]}” registrada para ${firstName(
        selectedOrder.clienteNome,
      )} (#${selectedOrder.numero}).`,
    });
  };

  const handleClear = () => {
    const confirmed = window.confirm(
      "Apagar todas as mensagens simuladas de WhatsApp deste navegador?",
    );
    if (!confirmed) return;
    clearWhatsAppMessages();
    setMessages([]);
    setFeedback({ tone: "success", message: "Histórico de mensagens apagado." });
  };

  const totalMessages = messages.length;
  const totalConversations = new Set(messages.map((message) => message.orderId)).size;

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Integração simulada"
        title="WhatsApp do cliente"
        description="Acompanhe a conversa como se estivesse no celular do cliente. As mensagens são disparadas ao mover os pedidos no Kanban e podem ser testadas manualmente abaixo."
        action={
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="success" className="gap-1.5 normal-case">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-success-500" />
              Simulação ativa
            </Badge>
            <Link
              to="/admin/pedidos"
              className={buttonClasses({ variant: "outline", size: "sm" })}
            >
              Abrir Kanban
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-carvao-200 bg-white p-4">
          <div className="flex items-center gap-2 text-[11px] font-semibold text-carvao-500">
            <MessageCircle className="h-3.5 w-3.5 text-success-600" />
            Mensagens registradas
          </div>
          <p className="mt-2 font-display text-2xl font-extrabold text-carvao-950">
            {totalMessages}
          </p>
        </div>
        <div className="rounded-2xl border border-carvao-200 bg-white p-4">
          <div className="flex items-center gap-2 text-[11px] font-semibold text-carvao-500">
            <Smartphone className="h-3.5 w-3.5 text-mel-700" />
            Conversas monitoradas
          </div>
          <p className="mt-2 font-display text-2xl font-extrabold text-carvao-950">
            {totalConversations}
          </p>
        </div>
        <div className="rounded-2xl border border-carvao-200 bg-white p-4">
          <div className="flex items-center gap-2 text-[11px] font-semibold text-carvao-500">
            <Sparkles className="h-3.5 w-3.5 text-brasa-600" />
            Gatilhos automáticos
          </div>
          <p className="mt-2 text-xs font-semibold leading-relaxed text-carvao-800">
            Em preparo · Saiu para entrega · Entregue · Cancelado
          </p>
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_400px]">
        <div className="space-y-4">
          <section className="rounded-2xl border border-carvao-200 bg-white">
            <div className="flex items-center justify-between gap-3 border-b border-carvao-100 px-5 py-4">
              <div className="flex items-center gap-2.5">
                <span className="grid h-8 w-8 place-items-center rounded-lg bg-success-50 text-success-600">
                  <Send className="h-4 w-4" />
                </span>
                <div>
                  <h2 className="text-sm font-bold text-carvao-950">
                    Disparar notificação
                  </h2>
                  <p className="text-[11px] text-carvao-400">
                    Simule o envio para o pedido selecionado
                  </p>
                </div>
              </div>
              {selectedOrder ? (
                <Badge
                  variant={orderStatusBadgeVariant(selectedOrder.status)}
                  className="normal-case"
                >
                  {ORDER_STATUS_LABEL[selectedOrder.status]}
                </Badge>
              ) : null}
            </div>

            <div className="px-5 py-4">
              {selectedOrder ? (
                <div className="rounded-xl bg-creme/70 px-4 py-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold text-carvao-950">
                        #{selectedOrder.numero} · {selectedOrder.clienteNome}
                      </p>
                      <p className="mt-0.5 text-[11px] text-carvao-500">
                        WhatsApp {maskPhone(selectedOrder.clienteWhatsapp)} ·{" "}
                        {formatCurrency(selectedOrder.total)} ·{" "}
                        {selectedOrder.tipo === "delivery" ? "Delivery" : "Retirada"}
                      </p>
                    </div>
                    <Link
                      to={`/admin/pedidos?pedido=${selectedOrder.id}`}
                      className="text-[11px] font-semibold text-brasa-700 underline-offset-2 hover:underline"
                    >
                      Ver no Kanban
                    </Link>
                  </div>
                </div>
              ) : (
                <p className="rounded-xl bg-creme/70 px-4 py-3 text-xs text-carvao-500">
                  Selecione uma conversa na lista abaixo para disparar uma mensagem.
                </p>
              )}

              <div className="mt-4 grid gap-2 sm:grid-cols-2">
                {TRIGGERS.map((trigger) => (
                  <button
                    key={trigger.status}
                    type="button"
                    disabled={!selectedOrder}
                    onClick={() => handleSend(trigger.status)}
                    className={cn(
                      "flex items-start gap-2.5 rounded-xl border px-3.5 py-3 text-left transition disabled:cursor-not-allowed disabled:opacity-45",
                      trigger.className,
                    )}
                  >
                    <trigger.icon className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>
                      <span className="block text-xs font-bold">{trigger.label}</span>
                      <span className="mt-0.5 block text-[10px] leading-relaxed opacity-75">
                        {trigger.description}
                      </span>
                    </span>
                  </button>
                ))}
              </div>

              <div className="mt-4 flex flex-col gap-2 border-t border-carvao-100 pt-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-[10px] leading-relaxed text-carvao-400">
                  As mesmas mensagens são registradas automaticamente ao mover o cartão
                  no Kanban.
                </p>
                <Button
                  variant="ghost"
                  size="sm"
                  className="shrink-0 text-vinho-600 hover:bg-vinho-50"
                  onClick={handleClear}
                  disabled={totalMessages === 0}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Limpar histórico
                </Button>
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-carvao-200 bg-white">
            <div className="flex items-center justify-between gap-3 border-b border-carvao-100 px-5 py-4">
              <div className="flex items-center gap-2.5">
                <span className="grid h-8 w-8 place-items-center rounded-lg bg-carvao-100 text-carvao-700">
                  <MessageCircle className="h-4 w-4" />
                </span>
                <div>
                  <h2 className="text-sm font-bold text-carvao-950">Conversas</h2>
                  <p className="text-[11px] text-carvao-400">
                    Pedidos recentes · clique para abrir no celular
                  </p>
                </div>
              </div>
              <Badge variant="outline">{conversations.length}</Badge>
            </div>

            {loading ? (
              <div className="flex items-center justify-center px-6 py-10">
                <Loader2 className="h-5 w-5 animate-spin text-brasa-500" />
              </div>
            ) : conversations.length > 0 ? (
              <ul className="divide-y divide-carvao-100 px-3 py-2">
                {conversations.map(({ order, count }) => {
                  const active = order.id === effectiveId;
                  return (
                    <li key={order.id}>
                      <button
                        type="button"
                        onClick={() => selectOrder(order.id)}
                        className={cn(
                          "flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left transition",
                          active
                            ? "bg-success-50 ring-1 ring-success-200"
                            : "hover:bg-creme/70",
                        )}
                      >
                        <span
                          className={cn(
                            "grid h-10 w-10 shrink-0 place-items-center rounded-full text-[11px] font-bold",
                            active
                              ? "bg-success-600 text-white"
                              : "bg-carvao-100 text-carvao-600",
                          )}
                        >
                          #{order.numero}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="flex flex-wrap items-center gap-1.5">
                            <span className="truncate text-sm font-semibold text-carvao-950">
                              {order.clienteNome}
                            </span>
                            <Badge
                              variant={orderStatusBadgeVariant(order.status)}
                              className="normal-case"
                            >
                              {ORDER_STATUS_LABEL[order.status]}
                            </Badge>
                          </span>
                          <span className="mt-0.5 block text-[11px] text-carvao-400">
                            {count === 0
                              ? "Sem mensagens ainda"
                              : `${count} ${count === 1 ? "mensagem" : "mensagens"} · ${maskPhone(
                                  order.clienteWhatsapp,
                                )}`}
                          </span>
                        </span>
                        <span
                          className={cn(
                            "grid h-6 min-w-6 place-items-center rounded-full px-1.5 text-[10px] font-bold",
                            count > 0
                              ? "bg-success-100 text-success-700"
                              : "bg-carvao-100 text-carvao-400",
                          )}
                        >
                          {count}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <div className="flex flex-col items-center px-6 py-10 text-center">
                <span className="grid h-12 w-12 place-items-center rounded-2xl bg-creme text-xl">
                  📭
                </span>
                <p className="mt-3 text-sm font-semibold text-carvao-900">
                  Nenhum pedido para monitorar
                </p>
                <p className="mt-1 max-w-sm text-xs leading-relaxed text-carvao-500">
                  Finalize um pedido pelo cardápio ou gere uma amostra no Kanban para
                  começar a simulação.
                </p>
                <Link
                  to="/admin/pedidos"
                  className={buttonClasses({
                    variant: "outline",
                    size: "sm",
                    className: "mt-4",
                  })}
                >
                  Ir para o Kanban
                </Link>
              </div>
            )}
          </section>
        </div>

        <div className="xl:sticky xl:top-24 xl:self-start">
          <div className="rounded-2xl border border-carvao-200 bg-white p-4">
            <div className="mb-3 flex items-center justify-between gap-2">
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-carvao-400">
                Celular do cliente
              </p>
              <Badge variant="outline" className="gap-1 normal-case">
                <Smartphone className="h-3 w-3" />
                Simulação
              </Badge>
            </div>

            <PhoneChat
              order={selectedOrder}
              messages={conversation}
              loading={loading}
            />
          </div>
        </div>
      </div>

      <div className="flex items-start gap-2.5 rounded-2xl border border-success-200 bg-success-50 px-4 py-3.5 text-xs leading-relaxed text-success-900">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
        <p>
          <strong className="font-semibold">Integração simulada:</strong> os gatilhos de
          status chamam <code className="rounded bg-white/70 px-1 py-0.5 font-mono text-[10px]">
            sendWhatsAppOrderStatus
          </code>{" "}
          e gravam a mensagem localmente. Para produção, substitua essa função por uma
          chamada à WhatsApp Cloud API (via Edge Function) e mantenha o mesmo fluxo de
          eventos.
        </p>
      </div>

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
            <CheckCheck className="mt-0.5 h-4 w-4 shrink-0 text-success-600" />
          ) : (
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-vinho-600" />
          )}
          <span className="leading-relaxed">{feedback.message}</span>
        </div>
      ) : null}
    </div>
  );
}
