import { RESTAURANT } from "@/data/menu";
import { supabase } from "@/lib/supabase";
import { dispatchOrderStatusNotification } from "@/lib/whatsapp";
import { readDemoRestaurantSettings } from "@/lib/restaurantSettings";
import type {
  Address,
  AppUser,
  CartItem,
  OrderAddonView,
  OrderItemView,
  OrderStatus,
  OrderType,
  OrderView,
  PaymentMethod,
  Product,
} from "@/types";
import type {
  CreateOrderPayload,
  CreateOrderResult,
  OrderItemRow,
  OrderRow,
} from "@/types/database";

const DEMO_ORDERS_KEY = "brasa:demo:orders:v1";
const DEMO_ORDERS_EVENT = "brasa:orders-changed";
let realtimeChannelSeq = 0;

/** Transições aceitas pelo banco (trigger `orders_status_guard`). */
export const ORDER_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  novo: ["preparando", "cancelado"],
  preparando: ["saindo", "cancelado"],
  saindo: ["entregue", "cancelado"],
  entregue: [],
  cancelado: [],
};

export const NEXT_ORDER_STATUS: Partial<Record<OrderStatus, OrderStatus>> = {
  novo: "preparando",
  preparando: "saindo",
  saindo: "entregue",
};

export const NEXT_ORDER_STATUS_LABEL: Partial<Record<OrderStatus, string>> = {
  novo: "Iniciar preparo",
  preparando: "Despachar entrega",
  saindo: "Confirmar entrega",
};

export function canTransitionOrder(from: OrderStatus, to: OrderStatus) {
  return ORDER_TRANSITIONS[from].includes(to);
}

export function nextOrderStatus(status: OrderStatus): OrderStatus | null {
  return NEXT_ORDER_STATUS[status] ?? null;
}

interface CreateOrderInput {
  user: AppUser;
  items: CartItem[];
  payment: PaymentMethod;
  tipo?: OrderType;
  observacao?: string;
  trocoPara?: number | null;
}

interface DemoOrdersStore {
  version: 1;
  orders: OrderView[];
}

function makeId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `id-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function readDemoOrders(): DemoOrdersStore {
  try {
    const raw = localStorage.getItem(DEMO_ORDERS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<DemoOrdersStore>;
      if (parsed.version === 1 && Array.isArray(parsed.orders)) {
        return { version: 1, orders: parsed.orders };
      }
    }
  } catch {
    // Armazenamento inválido — recomeça vazio.
  }
  return { version: 1, orders: [] };
}

function writeDemoOrders(store: DemoOrdersStore) {
  try {
    localStorage.setItem(DEMO_ORDERS_KEY, JSON.stringify(store));
  } catch {
    // Pedido segue apenas em memória.
  }
  notifyDemoOrdersChanged();
}

function notifyDemoOrdersChanged() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(DEMO_ORDERS_EVENT));
}

function userAddress(user: AppUser): Address {
  return {
    cep: user.cep,
    endereco: user.endereco,
    numero: user.numero,
    complemento: user.complemento,
    bairro: user.bairro,
    cidade: user.cidade,
    estado: user.estado,
  };
}

function zoneFor(bairro: string) {
  return RESTAURANT.zonas.find(
    (zone) => zone.bairro.toLowerCase() === bairro.trim().toLowerCase(),
  );
}

function cartSubtotal(items: CartItem[]) {
  return items.reduce((total, item) => total + item.unitPrice * item.quantity, 0);
}

function orderItemViews(items: CartItem[]): OrderItemView[] {
  return items.map((item) => ({
    id: makeId(),
    nomeProduto: item.product.nome,
    precoUnitario: item.unitPrice,
    quantidade: item.quantity,
    adicionais: item.addons.map((addon) => ({
      id: addon.id,
      nome: addon.nome,
      preco: addon.preco,
      quantidade: addon.quantidade,
    })),
    observacao: item.observacao,
    total: item.unitPrice * item.quantity,
  }));
}

// ============================================================================
// CRIAÇÃO DO PEDIDO
// ============================================================================
export async function createOrder(input: CreateOrderInput): Promise<CreateOrderResult> {
  if (input.items.length === 0) {
    throw new Error("Adicione ao menos um item ao pedido.");
  }

  const tipo = input.tipo ?? "delivery";
  const troco = input.payment === "dinheiro" ? input.trocoPara ?? null : null;

  if (supabase) {
    const payload: CreateOrderPayload = {
      tipo,
      forma_pagamento: input.payment,
      observacoes: input.observacao?.trim() || undefined,
      troco_para: troco ?? undefined,
      endereco: tipo === "delivery" ? userAddress(input.user) : undefined,
      itens: input.items.map((item) => ({
        produto_id: item.product.id,
        quantidade: item.quantity,
        adicionais: item.addons.flatMap((addon) =>
          Array.from({ length: addon.quantidade }, () => addon.id),
        ),
        observacao: item.observacao.trim() || undefined,
      })),
    };

    const { data, error } = await supabase.rpc("create_order", { p_payload: payload });
    if (error) throw new Error(error.message);
    if (!data) throw new Error("Não foi possível registrar o pedido.");
    return data;
  }

  const subtotal = cartSubtotal(input.items);
  const operationSettings = readDemoRestaurantSettings();
  if (tipo === "delivery" && subtotal < operationSettings.pedidoMinimo) {
    throw new Error(
      `Pedido mínimo de ${new Intl.NumberFormat("pt-BR", {
        style: "currency",
        currency: "BRL",
        }).format(operationSettings.pedidoMinimo)} não atingido.`,
    );
  }

  const zone = tipo === "delivery" ? zoneFor(input.user.bairro) : undefined;
  const fee = tipo === "delivery" ? zone?.taxa ?? operationSettings.taxaEntregaPadrao : 0;
  const total = subtotal + fee;
  const previsaoMin = zone?.tempoMin ?? operationSettings.tempoEntregaMin;
  const previsaoMax = zone?.tempoMax ?? operationSettings.tempoEntregaMax;
  const store = readDemoOrders();
  const numero = store.orders.reduce((max, order) => Math.max(max, order.numero), 1000) + 1;
  const createdAt = new Date();
  const id = makeId();

  const order: OrderView = {
    id,
    numero,
    clienteId: input.user.id,
    clienteNome: input.user.nome,
    clienteWhatsapp: input.user.whatsapp,
    status: "novo",
    tipo,
    statusPagamento: "pendente",
    formaPagamento: input.payment,
    subtotal,
    taxaEntrega: fee,
    total,
    observacoes: input.observacao?.trim() ?? "",
    trocoPara: troco,
    endereco: tipo === "delivery" ? userAddress(input.user) : null,
    criadoEm: createdAt.toISOString(),
    previsaoEntrega: new Date(
      createdAt.getTime() + previsaoMax * 60 * 1000,
    ).toISOString(),
    atualizadoEm: createdAt.toISOString(),
    itens: orderItemViews(input.items),
  };

  store.orders = [order, ...store.orders].slice(0, 60);
  writeDemoOrders(store);

  return {
    pedido_id: id,
    numero,
    subtotal,
    taxa_entrega: fee,
    total,
    previsao_min: previsaoMin,
    previsao_max: previsaoMax,
  };
}

// ============================================================================
// LEITURA DO PEDIDO
// ============================================================================
function aggregateAddons(addons: OrderItemRow["adicionais"]): OrderAddonView[] {
  const grouped = new Map<string, OrderAddonView>();
  for (const addon of addons ?? []) {
    const current = grouped.get(addon.id);
    if (current) {
      grouped.set(addon.id, { ...current, quantidade: current.quantidade + 1 });
    } else {
      grouped.set(addon.id, {
        id: addon.id,
        nome: addon.nome,
        preco: Number(addon.preco),
        quantidade: 1,
      });
    }
  }
  return [...grouped.values()];
}

function mapOrder(row: OrderRow, items: OrderItemRow[]): OrderView {
  return {
    id: row.id,
    numero: row.numero,
    clienteId: row.cliente_id,
    clienteNome: row.cliente_nome,
    clienteWhatsapp: row.cliente_whatsapp ?? "",
    status: row.status as OrderStatus,
    statusPagamento: row.status_pagamento,
    tipo: row.tipo,
    formaPagamento: row.forma_pagamento,
    subtotal: Number(row.subtotal),
    taxaEntrega: Number(row.taxa_entrega),
    total: Number(row.total),
    observacoes: row.observacoes ?? "",
    trocoPara: row.troco_para === null ? null : Number(row.troco_para),
    endereco: row.endereco_entrega,
    criadoEm: row.created_at,
    previsaoEntrega: row.previsao_entrega,
    atualizadoEm: row.updated_at,
    saiuEm: row.saiu_em,
    entregueEm: row.entregue_em,
    canceladoEm: row.cancelado_em,
    itens: items.map((item) => ({
      id: item.id,
      nomeProduto: item.nome_produto,
      precoUnitario: Number(item.preco_unitario),
      quantidade: item.quantidade,
      adicionais: aggregateAddons(item.adicionais),
      observacao: item.observacao ?? "",
      total: Number(item.total),
    })),
  };
}

export async function fetchOrder(orderId: string, userId: string): Promise<OrderView | null> {
  if (supabase) {
    const { data: order, error } = await supabase
      .from("orders")
      .select("*")
      .eq("id", orderId)
      .maybeSingle();

    if (error) throw new Error(error.message);
    if (!order || order.cliente_id !== userId) return null;

    const { data: items, error: itemsError } = await supabase
      .from("order_items")
      .select("*")
      .eq("order_id", orderId)
      .order("created_at", { ascending: true });

    if (itemsError) throw new Error(itemsError.message);
    return mapOrder(order, items ?? []);
  }

  const store = readDemoOrders();
  return (
    store.orders.find((order) => order.id === orderId && order.clienteId === userId) ?? null
  );
}

export async function fetchMyOrders(userId: string): Promise<OrderView[]> {
  if (supabase) {
    const { data, error } = await supabase
      .from("orders")
      .select("*")
      .eq("cliente_id", userId)
      .order("created_at", { ascending: false })
      .limit(30);
    if (error) throw new Error(error.message);
    if (!data || data.length === 0) return [];

    const { data: items, error: itemsError } = await supabase
      .from("order_items")
      .select("*")
      .in(
        "order_id",
        data.map((order) => order.id),
      );
    if (itemsError) throw new Error(itemsError.message);

    const byOrder = new Map<string, OrderItemRow[]>();
    for (const item of items ?? []) {
      const list = byOrder.get(item.order_id) ?? [];
      list.push(item);
      byOrder.set(item.order_id, list);
    }
    return data.map((order) => mapOrder(order, byOrder.get(order.id) ?? []));
  }

  return readDemoOrders().orders.filter((order) => order.clienteId === userId);
}

// ============================================================================
// ADMIN — LEITURA E MOVIMENTAÇÃO NO KANBAN
// ============================================================================
export async function fetchAllOrders(): Promise<OrderView[]> {
  if (supabase) {
    const { data, error } = await supabase
      .from("orders")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(500);

    if (error) throw new Error(error.message);
    if (!data || data.length === 0) return [];

    const { data: items, error: itemsError } = await supabase
      .from("order_items")
      .select("*")
      .in(
        "order_id",
        data.map((order) => order.id),
      )
      .order("created_at", { ascending: true });

    if (itemsError) throw new Error(itemsError.message);

    const byOrder = new Map<string, OrderItemRow[]>();
    for (const item of items ?? []) {
      const list = byOrder.get(item.order_id) ?? [];
      list.push(item);
      byOrder.set(item.order_id, list);
    }

    return data.map((order) => mapOrder(order, byOrder.get(order.id) ?? []));
  }

  return [...readDemoOrders().orders].sort(
    (a, b) => new Date(b.criadoEm).getTime() - new Date(a.criadoEm).getTime(),
  );
}

export async function updateOrderStatus(
  orderId: string,
  status: OrderStatus,
  observacao?: string,
): Promise<void> {
  if (supabase) {
    const { error } = await supabase.rpc("set_order_status", {
      p_order_id: orderId,
      p_status: status,
      p_observacao: observacao?.trim() || null,
    });
    if (error) throw new Error(error.message);

    // Integração simulada: busca os dados de contato para registrar a mensagem.
    // Em produção, um webhook/Edge Function no banco faria este envio.
    try {
      const { data } = await supabase
        .from("orders")
        .select(
          "id, numero, cliente_id, cliente_nome, cliente_whatsapp, tipo, previsao_entrega",
        )
        .eq("id", orderId)
        .maybeSingle();

      if (data) {
        dispatchOrderStatusNotification(
          {
            id: data.id,
            numero: data.numero,
            clienteId: data.cliente_id,
            clienteNome: data.cliente_nome,
            clienteWhatsapp: data.cliente_whatsapp,
            tipo: data.tipo,
            previsaoEntrega: data.previsao_entrega,
          },
          status,
        );
      }
    } catch {
      // A simulação nunca deve impedir a atualização do pedido.
    }
    return;
  }

  const store = readDemoOrders();
  const order = store.orders.find((item) => item.id === orderId);
  if (!order) throw new Error("Pedido não encontrado.");

  if (order.status !== status && !canTransitionOrder(order.status, status)) {
    throw new Error(
      `Transição inválida: ${order.status} → ${status}. Siga a ordem do fluxo de preparo.`,
    );
  }

  const previousStatus = order.status;
  const now = new Date().toISOString();
  store.orders = store.orders.map((item) => {
    if (item.id !== orderId) return item;
    return {
      ...item,
      status,
      atualizadoEm: now,
      saiuEm: status === "saindo" ? now : item.saiuEm,
      entregueEm: status === "entregue" ? now : item.entregueEm,
      canceladoEm: status === "cancelado" ? now : item.canceladoEm,
    };
  });
  writeDemoOrders(store);

  if (previousStatus !== status) {
    const updated = store.orders.find((item) => item.id === orderId);
    if (updated) dispatchOrderStatusNotification(updated, status);
  }
}

/**
 * Assina as mudanças de pedidos.
 * - Supabase: canal Realtime em `orders` + `order_status_history`.
 * - Demo: evento customizado (mesma aba) e `storage` (outras abas).
 * Passe `orderId` para acompanhar um pedido específico (área do cliente).
 */
export function subscribeToOrders(listener: () => void, orderId?: string): () => void {
  const client = supabase;
  if (client) {
    realtimeChannelSeq += 1;
    const channel = client
      .channel(`orders-live-${orderId ?? "all"}-${realtimeChannelSeq}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "orders",
          ...(orderId ? { filter: `id=eq.${orderId}` } : {}),
        },
        () => listener(),
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "order_status_history",
          ...(orderId ? { filter: `order_id=eq.${orderId}` } : {}),
        },
        () => listener(),
      )
      .subscribe();

    return () => {
      void client.removeChannel(channel);
    };
  }

  if (typeof window === "undefined") return () => undefined;

  const onStorage = (event: StorageEvent) => {
    if (event.key === DEMO_ORDERS_KEY) listener();
  };

  window.addEventListener("storage", onStorage);
  window.addEventListener(DEMO_ORDERS_EVENT, listener);

  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(DEMO_ORDERS_EVENT, listener);
  };
}

// ============================================================================
// DEMONSTRAÇÃO — PEDIDOS DE EXEMPLO
// ============================================================================
const DEMO_CUSTOMERS = [
  {
    nome: "Ana Beatriz Souza",
    whatsapp: "11987654321",
    cep: "05724000",
    endereco: "Rua das Palmeiras",
    numero: "120",
    complemento: "Apto 42",
    bairro: "Vila Andrade",
    cidade: "São Paulo",
    estado: "SP",
  },
  {
    nome: "Carlos Eduardo Lima",
    whatsapp: "11976543210",
    cep: "01310100",
    endereco: "Av. Paulista",
    numero: "1580",
    complemento: "",
    bairro: "Bela Vista",
    cidade: "São Paulo",
    estado: "SP",
  },
  {
    nome: "Fernanda Oliveira",
    whatsapp: "11965432109",
    cep: "01415000",
    endereco: "Rua Oscar Freire",
    numero: "830",
    complemento: "Casa 2",
    bairro: "Jardins",
    cidade: "São Paulo",
    estado: "SP",
  },
  {
    nome: "Rafael Martins",
    whatsapp: "11954321098",
    cep: "04077001",
    endereco: "Av. Ibirapuera",
    numero: "2120",
    complemento: "Bloco B",
    bairro: "Moema",
    cidade: "São Paulo",
    estado: "SP",
  },
  {
    nome: "Juliana Castro",
    whatsapp: "11943210987",
    cep: "05422000",
    endereco: "Rua dos Pinheiros",
    numero: "455",
    complemento: "",
    bairro: "Pinheiros",
    cidade: "São Paulo",
    estado: "SP",
  },
];

/** Cria pedidos fictícios no modo demo para exercitar Kanban, métricas e CSV. */
export function seedDemoOrders(products: Product[], quantity = 16): OrderView[] {
  if (products.length === 0) return [];

  const store = readDemoOrders();
  let numero = store.orders.reduce((max, order) => Math.max(max, order.numero), 1000);
  const now = new Date();
  const created: OrderView[] = [];

  for (let index = 0; index < quantity; index += 1) {
    // Os três primeiros pedidos são de hoje (um em cada coluna ativa); os demais
    // são distribuídos nos dias anteriores para alimentar o gráfico.
    const daysAgo =
      index < 3 ? 0 : Math.min(7, 1 + Math.floor((index - 3) / 2));
    const customer = DEMO_CUSTOMERS[index % DEMO_CUSTOMERS.length];
    const createdAt = new Date(now);

    if (daysAgo === 0) {
      createdAt.setTime(now.getTime() - (index + 1) * 17 * 60 * 1000);
    } else {
      createdAt.setDate(now.getDate() - daysAgo);
      createdAt.setHours(18 + (index % 5), (index * 13) % 60, 0, 0);
    }

    let status: OrderStatus;
    if (daysAgo >= 2) {
      status = index % 11 === 0 ? "cancelado" : "entregue";
    } else if (daysAgo === 1) {
      status = index % 4 === 0 ? "saindo" : "entregue";
    } else {
      status = (["novo", "preparando", "saindo"] as const)[index % 3];
    }

    const tipo: OrderType = index % 6 === 0 ? "retirada" : "delivery";
    const itemCount = 1 + (index % 3);
    const itens: OrderItemView[] = Array.from({ length: itemCount }, (_, itemIndex) => {
      const product = products[(index * 3 + itemIndex) % products.length];
      const unitPrice = product.precoPromocional ?? product.preco;
      const quantidade = 1 + ((index + itemIndex) % 2);
      return {
        id: makeId(),
        nomeProduto: product.nome,
        precoUnitario: unitPrice,
        quantidade,
        adicionais:
          itemIndex === 0 && index % 3 === 0
            ? [
                {
                  id: "addon-farofa-extra",
                  nome: "Farofa extra",
                  preco: 3.9,
                  quantidade: 1,
                },
              ]
            : [],
        observacao: index % 5 === 0 ? "Sem cebola, por favor." : "",
        total:
          unitPrice * quantidade +
          (itemIndex === 0 && index % 3 === 0 ? 3.9 : 0),
      };
    });

    const subtotal = itens.reduce((total, item) => total + item.total, 0);
    const zone = tipo === "delivery" ? zoneFor(customer.bairro) : undefined;
    const operationSettings = readDemoRestaurantSettings();
    const fee =
      tipo === "delivery" ? zone?.taxa ?? operationSettings.taxaEntregaPadrao : 0;

    numero += 1;

    const saiuEm =
      status === "saindo" || status === "entregue"
        ? new Date(createdAt.getTime() + 35 * 60 * 1000).toISOString()
        : null;
    const entregueEm =
      status === "entregue"
        ? new Date(createdAt.getTime() + 52 * 60 * 1000).toISOString()
        : null;
    const canceladoEm =
      status === "cancelado"
        ? new Date(createdAt.getTime() + 12 * 60 * 1000).toISOString()
        : null;

    created.push({
      id: makeId(),
      numero,
      clienteId: `demo-cliente-${(index % DEMO_CUSTOMERS.length) + 1}`,
      clienteNome: customer.nome,
      clienteWhatsapp: customer.whatsapp,
      status,
      statusPagamento:
        status === "entregue" ? "pago" : status === "cancelado" ? "estornado" : "pendente",
      tipo,
      formaPagamento: (["pix", "cartao", "dinheiro"] as const)[index % 3],
      subtotal,
      taxaEntrega: fee,
      total: subtotal + fee,
      observacoes: index % 4 === 0 ? "Entregar na portaria." : "",
      trocoPara: null,
      endereco:
        tipo === "delivery"
          ? {
              cep: customer.cep,
              endereco: customer.endereco,
              numero: customer.numero,
              complemento: customer.complemento,
              bairro: customer.bairro,
              cidade: customer.cidade,
              estado: customer.estado,
            }
          : null,
      criadoEm: createdAt.toISOString(),
      previsaoEntrega: new Date(
        createdAt.getTime() + operationSettings.tempoEntregaMax * 60 * 1000,
      ).toISOString(),
      atualizadoEm:
        entregueEm ??
        canceladoEm ??
        saiuEm ??
        new Date(createdAt.getTime() + 5 * 60 * 1000).toISOString(),
      saiuEm,
      entregueEm,
      canceladoEm,
      itens,
    });
  }

  created.sort(
    (a, b) => new Date(b.criadoEm).getTime() - new Date(a.criadoEm).getTime(),
  );
  store.orders = [...created, ...store.orders].slice(0, 80);
  writeDemoOrders(store);

  return created;
}
