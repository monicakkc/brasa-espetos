import { RESTAURANT } from "@/data/menu";
import { firstName } from "@/lib/utils";
import type { OrderStatus, OrderType, WhatsAppMessage } from "@/types";

/**
 * Integração SIMULADA com o WhatsApp.
 *
 * O objetivo desta camada é reproduzir o comportamento de um provedor real
 * (por exemplo, a WhatsApp Cloud API da Meta) sem enviar nenhuma mensagem
 * de verdade. As mensagens são gravadas no `localStorage` e exibidas na
 * tela `/admin/whatsapp`, como se o cliente estivesse recebendo no celular.
 *
 * Para produção, troque `sendWhatsAppOrderStatus` por uma chamada a um
 * Edge Function do Supabase que fale com a API oficial. O restante do app
 * (gatilhos, tela de simulação e histórico) continua igual.
 */

const DEMO_WHATSAPP_KEY = "brasa:demo:whatsapp:v1";
const DEMO_WHATSAPP_EVENT = "brasa:whatsapp-changed";
const MAX_STORED_MESSAGES = 240;

/** Status que geram notificação para o cliente. */
export const WHATSAPP_NOTIFIABLE_STATUSES: OrderStatus[] = [
  "preparando",
  "saindo",
  "entregue",
  "cancelado",
];

/** Dados mínimos do pedido necessários para montar a mensagem. */
export interface WhatsAppOrderInfo {
  id: string;
  numero: number;
  clienteId?: string;
  clienteNome: string;
  clienteWhatsapp?: string | null;
  tipo?: OrderType;
  previsaoEntrega?: string | null;
}

interface WhatsAppStore {
  version: 1;
  messages: WhatsAppMessage[];
}

function makeId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `wa-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function readStore(): WhatsAppStore {
  try {
    const raw = localStorage.getItem(DEMO_WHATSAPP_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<WhatsAppStore>;
      if (parsed.version === 1 && Array.isArray(parsed.messages)) {
        return { version: 1, messages: parsed.messages };
      }
    }
  } catch {
    // Histórico inválido — recomeça vazio.
  }
  return { version: 1, messages: [] };
}

function notifyWhatsAppChanged() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(DEMO_WHATSAPP_EVENT));
}

function writeStore(store: WhatsAppStore) {
  try {
    localStorage.setItem(DEMO_WHATSAPP_KEY, JSON.stringify(store));
  } catch {
    // Histórico segue apenas em memória.
  }
  notifyWhatsAppChanged();
}

function deliveryWindow(order: WhatsAppOrderInfo) {
  if (!order.previsaoEntrega) return "";
  const time = new Intl.DateTimeFormat("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(order.previsaoEntrega));
  return ` e deve chegar por volta das *${time}*`;
}

/**
 * Modelos das mensagens. Retorna `null` para status que não notificam.
 * `preparando` = “preparo iniciado” e `saindo` = “saiu para entrega”.
 */
export function buildWhatsAppStatusMessage(
  order: WhatsAppOrderInfo,
  status: OrderStatus,
): string | null {
  const nome = firstName(order.clienteNome) || "cliente";

  switch (status) {
    case "preparando":
      return `Olá, ${nome}! 🔥 Seu pedido *#${order.numero}* entrou na brasa.\n\nO preparo já começou e avisaremos por aqui assim que ele sair para entrega.`;
    case "saindo":
      return `Boa notícia, ${nome}! 🛵\n\nSeu pedido *#${order.numero}* saiu para entrega${deliveryWindow(order)}.\n\nJá já tem brasa na sua mesa!`;
    case "entregue":
      return `Pedido *#${order.numero}* entregue! ✅\n\nBom apetite, ${nome}. Obrigado por pedir na ${RESTAURANT.nome} — se puder, conta pra gente como foi.`;
    case "cancelado":
      return `Olá, ${nome}. O pedido *#${order.numero}* foi cancelado. Se precisar de ajuda ou quiser fazer outro pedido, é só responder por aqui.`;
    default:
      return null;
  }
}

export function isWhatsAppStatusNotifiable(status: OrderStatus) {
  return WHATSAPP_NOTIFIABLE_STATUSES.includes(status);
}

/**
 * “Envia” a mensagem de mudança de status e devolve o registro salvo.
 * Em produção, esta é a função a ser substituída pela chamada ao provedor.
 */
export function sendWhatsAppOrderStatus(
  order: WhatsAppOrderInfo,
  status: OrderStatus,
): WhatsAppMessage | null {
  const body = buildWhatsAppStatusMessage(order, status);
  if (!body) return null;

  const message: WhatsAppMessage = {
    id: makeId(),
    orderId: order.id,
    orderNumero: order.numero,
    clienteId: order.clienteId ?? "",
    clienteNome: order.clienteNome,
    clienteWhatsapp: order.clienteWhatsapp ?? "",
    status,
    body,
    createdAt: new Date().toISOString(),
  };

  const store = readStore();
  store.messages = [message, ...store.messages].slice(0, MAX_STORED_MESSAGES);
  writeStore(store);

  return message;
}

/**
 * Dispara a notificação sem deixar uma falha de simulação quebrar a
 * movimentação do pedido. Use após persistir a mudança de status.
 */
export function dispatchOrderStatusNotification(
  order: WhatsAppOrderInfo,
  status: OrderStatus,
): WhatsAppMessage | null {
  if (!isWhatsAppStatusNotifiable(status)) return null;
  try {
    return sendWhatsAppOrderStatus(order, status);
  } catch {
    return null;
  }
}

/** Atalho explícito para o gatilho “preparo iniciado”. */
export function sendOrderPreparingMessage(order: WhatsAppOrderInfo) {
  return sendWhatsAppOrderStatus(order, "preparando");
}

/** Atalho explícito para o gatilho “saiu para entrega”. */
export function sendOrderOutForDeliveryMessage(order: WhatsAppOrderInfo) {
  return sendWhatsAppOrderStatus(order, "saindo");
}

export function fetchWhatsAppMessages(): WhatsAppMessage[] {
  return [...readStore().messages].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );
}

export function fetchWhatsAppConversation(orderId: string): WhatsAppMessage[] {
  return fetchWhatsAppMessages()
    .filter((message) => message.orderId === orderId)
    .sort(
      (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
    );
}

export function clearWhatsAppMessages() {
  writeStore({ version: 1, messages: [] });
}

/**
 * Atualizações em tempo real da “caixa de saída”.
 * - Mesma aba: evento customizado.
 * - Outras abas: evento `storage`.
 */
export function subscribeToWhatsAppMessages(listener: () => void): () => void {
  if (typeof window === "undefined") return () => undefined;

  const onStorage = (event: StorageEvent) => {
    if (event.key === DEMO_WHATSAPP_KEY) listener();
  };

  window.addEventListener("storage", onStorage);
  window.addEventListener(DEMO_WHATSAPP_EVENT, listener);

  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(DEMO_WHATSAPP_EVENT, listener);
  };
}
