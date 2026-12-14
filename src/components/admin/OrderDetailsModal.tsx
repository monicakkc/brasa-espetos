import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Bike,
  CheckCircle2,
  MessageCircle,
  ReceiptText,
  ShoppingBag,
  Smartphone,
  Trash2,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import {
  NEXT_ORDER_STATUS_LABEL,
  nextOrderStatus,
} from "@/lib/orders";
import {
  ORDER_STATUS_LABEL,
  PAYMENT_METHOD_LABEL,
  formatCurrency,
  formatDateTime,
  maskCep,
  maskPhone,
  onlyDigits,
  orderStatusBadgeVariant,
} from "@/lib/utils";
import type { OrderStatus, OrderView } from "@/types";

interface OrderDetailsModalProps {
  order: OrderView | null;
  open: boolean;
  busy?: boolean;
  onClose: () => void;
  onChangeStatus: (order: OrderView, status: OrderStatus) => void;
}

export function OrderDetailsModal({
  order,
  open,
  busy = false,
  onClose,
  onChangeStatus,
}: OrderDetailsModalProps) {
  const [confirmCancel, setConfirmCancel] = useState(false);

  useEffect(() => {
    setConfirmCancel(false);
  }, [order?.id, open]);

  if (!order) return null;

  const next = nextOrderStatus(order.status);
  const active = order.status !== "entregue" && order.status !== "cancelado";
  const whatsapp = onlyDigits(order.clienteWhatsapp);

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title={`Pedido #${order.numero}`}
      description={`${order.clienteNome} · ${formatDateTime(order.criadoEm)}`}
      footer={
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            {active ? (
              confirmCancel ? (
                <>
                  <Button
                    variant="danger"
                    size="sm"
                    loading={busy}
                    onClick={() => onChangeStatus(order, "cancelado")}
                  >
                    Confirmar cancelamento
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={busy}
                    onClick={() => setConfirmCancel(false)}
                  >
                    Voltar
                  </Button>
                </>
              ) : (
                <Button
                  variant="outline"
                  size="sm"
                  className="border-vinho-200 text-vinho-700 hover:border-vinho-300 hover:bg-vinho-50"
                  onClick={() => setConfirmCancel(true)}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Cancelar pedido
                </Button>
              )
            ) : (
              <span className="text-[11px] font-medium text-carvao-400">
                Pedido finalizado — não pode ser movido.
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 sm:justify-end">
            {whatsapp ? (
              <a
                href={`https://wa.me/55${whatsapp}?text=${encodeURIComponent(
                  `Olá, ${order.clienteNome.split(" ")[0]}! Sobre o pedido #${order.numero}:`,
                )}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-success-200 bg-success-50 px-3 text-xs font-semibold text-success-800 transition hover:bg-success-100"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                WhatsApp
              </a>
            ) : null}
            {next ? (
              <Button
                size="sm"
                loading={busy}
                onClick={() => onChangeStatus(order, next)}
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                {NEXT_ORDER_STATUS_LABEL[order.status]}
              </Button>
            ) : null}
          </div>
        </div>
      }
    >
      <div className="space-y-5 px-5 py-5 sm:px-6">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={orderStatusBadgeVariant(order.status)} className="normal-case">
            {ORDER_STATUS_LABEL[order.status]}
          </Badge>
          <Badge variant="outline" className="gap-1 normal-case">
            {order.tipo === "delivery" ? (
              <Bike className="h-3 w-3" />
            ) : (
              <ShoppingBag className="h-3 w-3" />
            )}
            {order.tipo === "delivery" ? "Delivery" : "Retirada"}
          </Badge>
          <Badge variant="outline" className="normal-case">
            {PAYMENT_METHOD_LABEL[order.formaPagamento]}
          </Badge>
          <Badge variant="outline" className="capitalize normal-case">
            Pagamento: {order.statusPagamento}
          </Badge>
        </div>

        <section className="rounded-xl border border-carvao-200 p-4">
          <div className="flex items-center gap-2">
            <ReceiptText className="h-4 w-4 text-carvao-400" />
            <h3 className="text-xs font-bold uppercase tracking-wide text-carvao-500">
              Itens do pedido
            </h3>
          </div>

          <ul className="mt-3 divide-y divide-carvao-100">
            {order.itens.map((item) => (
              <li key={item.id} className="flex items-start justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-carvao-950">
                    {item.quantidade}x {item.nomeProduto}
                  </p>
                  {item.adicionais.length > 0 ? (
                    <p className="mt-0.5 text-[11px] leading-snug text-carvao-400">
                      {item.adicionais
                        .map(
                          (addon) =>
                            `+ ${addon.quantidade > 1 ? `${addon.quantidade}x ` : ""}${addon.nome}`,
                        )
                        .join(" · ")}
                    </p>
                  ) : null}
                  {item.observacao ? (
                    <p className="mt-0.5 text-[11px] italic text-carvao-400">
                      “{item.observacao}”
                    </p>
                  ) : null}
                </div>
                <span className="shrink-0 text-sm font-semibold text-carvao-900">
                  {formatCurrency(item.total)}
                </span>
              </li>
            ))}
          </ul>
        </section>

        <div className="grid gap-4 sm:grid-cols-2">
          <section className="rounded-xl border border-carvao-200 p-4">
            <h3 className="text-xs font-bold uppercase tracking-wide text-carvao-500">
              Cliente
            </h3>
            <p className="mt-2 text-sm font-semibold text-carvao-950">{order.clienteNome}</p>
            <p className="mt-0.5 text-xs text-carvao-500">
              WhatsApp: {order.clienteWhatsapp ? maskPhone(order.clienteWhatsapp) : "—"}
            </p>
            <Link
              to={`/admin/whatsapp?pedido=${order.id}`}
              className="mt-2 inline-flex items-center gap-1.5 text-[11px] font-semibold text-success-700 underline-offset-2 hover:underline"
            >
              <Smartphone className="h-3.5 w-3.5" />
              Ver notificações simuladas
            </Link>
            {order.endereco ? (
              <div className="mt-2 text-xs leading-relaxed text-carvao-500">
                <p className="font-medium text-carvao-700">
                  {order.endereco.endereco}, {order.endereco.numero}
                  {order.endereco.complemento ? ` — ${order.endereco.complemento}` : ""}
                </p>
                <p>
                  {order.endereco.bairro} · {order.endereco.cidade}/{order.endereco.estado}
                </p>
                <p>CEP {maskCep(order.endereco.cep)}</p>
              </div>
            ) : (
              <p className="mt-2 text-xs text-carvao-500">Retirada no restaurante.</p>
            )}
          </section>

          <section className="rounded-xl border border-carvao-200 p-4">
            <h3 className="text-xs font-bold uppercase tracking-wide text-carvao-500">
              Resumo
            </h3>
            <dl className="mt-3 space-y-1.5 text-xs">
              <div className="flex items-center justify-between">
                <dt className="text-carvao-500">Subtotal</dt>
                <dd className="font-medium text-carvao-900">{formatCurrency(order.subtotal)}</dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-carvao-500">Taxa de entrega</dt>
                <dd className="font-medium text-carvao-900">
                  {formatCurrency(order.taxaEntrega)}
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
            <div className="mt-3 flex items-end justify-between border-t border-carvao-100 pt-2.5">
              <span className="text-xs font-semibold text-carvao-600">Total</span>
              <span className="font-display text-lg font-extrabold text-carvao-950">
                {formatCurrency(order.total)}
              </span>
            </div>
          </section>
        </div>

        {order.observacoes ? (
          <div className="rounded-xl border border-brasa-200 bg-brasa-50 px-4 py-3">
            <p className="text-[11px] font-bold uppercase tracking-wide text-brasa-800">
              Observação do cliente
            </p>
            <p className="mt-1 text-xs leading-relaxed text-brasa-900">{order.observacoes}</p>
          </div>
        ) : null}

        <p className="text-[10px] leading-relaxed text-carvao-400">
          O fluxo do Kanban segue a ordem: Pendente → Em preparo → Saiu para entrega →
          Entregue. Depois de entregue, o pedido não pode ser movido.
        </p>
      </div>
    </Modal>
  );
}
