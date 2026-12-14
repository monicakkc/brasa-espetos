import type { DragEventHandler } from "react";
import {
  ArrowRight,
  Bike,
  Clock,
  Loader2,
  MapPin,
  MessageCircle,
  ReceiptText,
  ShoppingBag,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import {
  NEXT_ORDER_STATUS_LABEL,
  nextOrderStatus,
} from "@/lib/orders";
import {
  ORDER_STATUS_LABEL,
  PAYMENT_METHOD_LABEL,
  cn,
  formatCurrency,
  formatElapsed,
  onlyDigits,
} from "@/lib/utils";
import type { OrderView } from "@/types";

interface OrderCardProps {
  order: OrderView;
  dragging?: boolean;
  busy?: boolean;
  draggable?: boolean;
  onDragStart?: DragEventHandler<HTMLElement>;
  onDragEnd?: () => void;
  onOpen: (order: OrderView) => void;
  onAdvance?: (order: OrderView) => void;
}

export function OrderCard({
  order,
  dragging = false,
  busy = false,
  draggable = true,
  onDragStart,
  onDragEnd,
  onOpen,
  onAdvance,
}: OrderCardProps) {
  const itemCount = order.itens.reduce((total, item) => total + item.quantidade, 0);
  const summary = order.itens
    .slice(0, 2)
    .map((item) => `${item.quantidade}x ${item.nomeProduto}`)
    .join(" · ");
  const remaining = order.itens.length - 2;
  const next = nextOrderStatus(order.status);
  const whatsapp = onlyDigits(order.clienteWhatsapp);
  const active = order.status !== "entregue" && order.status !== "cancelado";

  return (
    <article
      role="button"
      tabIndex={0}
      draggable={draggable && active}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      onClick={() => onOpen(order)}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onOpen(order);
        }
      }}
      aria-label={`Pedido ${order.numero}, ${order.clienteNome}, ${ORDER_STATUS_LABEL[order.status]}`}
      className={cn(
        "group cursor-grab rounded-xl border border-carvao-200 bg-white p-3.5 text-left shadow-[0_1px_2px_rgba(20,16,13,0.04)] transition",
        "hover:-translate-y-0.5 hover:border-brasa-300 hover:shadow-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brasa-400",
        dragging && "cursor-grabbing opacity-40",
        busy && "pointer-events-none opacity-70",
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wide text-carvao-400">
            <ReceiptText className="h-3 w-3" />
            Pedido #{order.numero}
          </p>
          <p className="mt-1 truncate text-sm font-bold text-carvao-950">
            {order.clienteNome}
          </p>
        </div>
        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-creme px-2 py-1 text-[10px] font-semibold text-carvao-500">
          <Clock className="h-3 w-3" />
          {formatElapsed(order.criadoEm)}
        </span>
      </div>

      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
        <Badge variant="outline" className="gap-1 py-0.5 text-[9px] normal-case">
          {order.tipo === "delivery" ? (
            <Bike className="h-3 w-3" />
          ) : (
            <ShoppingBag className="h-3 w-3" />
          )}
          {order.tipo === "delivery" ? "Delivery" : "Retirada"}
        </Badge>
        <Badge variant="outline" className="py-0.5 text-[9px] normal-case">
          {PAYMENT_METHOD_LABEL[order.formaPagamento]}
        </Badge>
        <span className="text-[10px] font-medium text-carvao-400">
          {itemCount} {itemCount === 1 ? "item" : "itens"}
        </span>
      </div>

      <p className="mt-2 line-clamp-2 text-[11px] leading-snug text-carvao-500">
        {summary}
        {remaining > 0 ? ` · +${remaining}` : ""}
      </p>

      {order.endereco ? (
        <p className="mt-1.5 flex items-center gap-1 text-[10px] text-carvao-400">
          <MapPin className="h-3 w-3 shrink-0" />
          {order.endereco.bairro} · {order.endereco.endereco}, {order.endereco.numero}
        </p>
      ) : null}

      <div className="mt-3 flex items-center justify-between gap-2 border-t border-carvao-100 pt-2.5">
        <span className="font-display text-sm font-extrabold text-carvao-950">
          {formatCurrency(order.total)}
        </span>

        <div className="flex items-center gap-1">
          {whatsapp ? (
            <a
              href={`https://wa.me/55${whatsapp}?text=${encodeURIComponent(
                `Olá, ${order.clienteNome.split(" ")[0]}! Sobre o pedido #${order.numero}:`,
              )}`}
              target="_blank"
              rel="noreferrer"
              onClick={(event) => event.stopPropagation()}
              aria-label={`Falar com ${order.clienteNome} no WhatsApp`}
              className="grid h-7 w-7 place-items-center rounded-lg text-success-600 transition hover:bg-success-50"
            >
              <MessageCircle className="h-3.5 w-3.5" />
            </a>
          ) : null}

          {next && onAdvance ? (
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                onAdvance(order);
              }}
              disabled={busy}
              title={NEXT_ORDER_STATUS_LABEL[order.status]}
              className="inline-flex h-7 items-center gap-1 rounded-lg bg-carvao-950 px-2 text-[10px] font-bold text-creme transition hover:bg-carvao-800 disabled:opacity-50"
            >
              {busy ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : (
                <ArrowRight className="h-3 w-3" />
              )}
              {NEXT_ORDER_STATUS_LABEL[order.status]}
            </button>
          ) : (
            <span className="inline-flex h-7 items-center gap-1 rounded-lg bg-creme px-2 text-[10px] font-semibold text-carvao-500">
              Ver detalhes
              <ArrowRight className="h-3 w-3" />
            </span>
          )}
        </div>
      </div>
    </article>
  );
}
