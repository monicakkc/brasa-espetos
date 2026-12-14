import type { Address } from "@/types";

/**
 * Tipos do banco de dados do Brasa & Corte.
 *
 * Espelham `supabase/schema.sql`. Quando o projeto estiver conectado ao
 * Supabase, estes tipos podem ser substituídos pelos gerados com:
 *
 *   npx supabase gen types typescript --project-id SEU_ID > src/types/database.ts
 */

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type UserRole = "admin" | "cliente";
export type OrderStatus =
  | "novo"
  | "preparando"
  | "saindo"
  | "entregue"
  | "cancelado";
export type OrderType = "delivery" | "retirada";
export type PaymentMethod = "pix" | "cartao" | "dinheiro";
export type PaymentStatus = "pendente" | "pago" | "estornado";

type InsertOf<Row, Required extends keyof Row> = Partial<Row> &
  Pick<Row, Required>;

// ============================================================================
// PERFIS
// ============================================================================
export type ProfileRow = {
  id: string;
  nome: string;
  email: string;
  role: UserRole;
  telefone: string | null;
  whatsapp: string | null;
  cep: string | null;
  endereco: string | null;
  numero: string | null;
  complemento: string | null;
  bairro: string | null;
  cidade: string | null;
  estado: string | null;
  created_at: string;
  updated_at: string;
};

export type ProfileInsert = InsertOf<ProfileRow, "id" | "nome" | "email">;
export type ProfileUpdate = Partial<ProfileRow>;

// ============================================================================
// CARDÁPIO
// ============================================================================
export type CategoryRow = {
  id: string;
  slug: string;
  nome: string;
  descricao: string | null;
  emoji: string;
  ordem: number;
  ativo: boolean;
  created_at: string;
  updated_at: string;
};

export type CategoryInsert = InsertOf<CategoryRow, "slug" | "nome">;
export type CategoryUpdate = Partial<CategoryRow>;

export type ProductRow = {
  id: string;
  category_id: string;
  nome: string;
  slug: string;
  descricao: string | null;
  preco: number;
  preco_promocional: number | null;
  imagem_url: string | null;
  emoji: string;
  destaque: boolean;
  tag: string | null;
  ativo: boolean;
  ordem: number;
  created_at: string;
  updated_at: string;
};

export type ProductInsert = InsertOf<
  ProductRow,
  "category_id" | "nome" | "slug" | "preco"
>;
export type ProductUpdate = Partial<ProductRow>;

export type AddonRow = {
  id: string;
  slug: string;
  nome: string;
  descricao: string | null;
  preco: number;
  max_por_item: number;
  ativo: boolean;
  ordem: number;
  created_at: string;
  updated_at: string;
};

export type AddonInsert = InsertOf<AddonRow, "slug" | "nome">;
export type AddonUpdate = Partial<AddonRow>;

export type ProductAddonRow = {
  product_id: string;
  addon_id: string;
  preco_personalizado: number | null;
  ativo: boolean;
};

export type ProductAddonInsert = InsertOf<
  ProductAddonRow,
  "product_id" | "addon_id"
>;
export type ProductAddonUpdate = Partial<ProductAddonRow>;

// ============================================================================
// CONFIGURAÇÕES DE DELIVERY
// ============================================================================
export type DeliveryZone = {
  bairro: string;
  taxa: number;
  tempo_min: number;
  tempo_max: number;
};

export type DeliverySettingsRow = {
  id: number;
  nome_restaurante: string;
  whatsapp: string | null;
  telefone: string | null;
  endereco: string | null;
  aceitar_pedidos: boolean;
  pedido_minimo: number;
  taxa_entrega_padrao: number;
  tempo_entrega_min: number;
  tempo_entrega_max: number;
  formas_pagamento: PaymentMethod[];
  horarios: Json;
  zonas_entrega: DeliveryZone[];
  pix_chave: string | null;
  observacoes: string | null;
  updated_at: string;
};

export type DeliverySettingsInsert = Partial<DeliverySettingsRow>;
export type DeliverySettingsUpdate = Partial<DeliverySettingsRow>;

// ============================================================================
// PEDIDOS
// ============================================================================
export type OrderItemAddon = {
  id: string;
  nome: string;
  preco: number;
};

export type OrderRow = {
  id: string;
  numero: number;
  cliente_id: string;
  status: OrderStatus;
  tipo: OrderType;
  status_pagamento: PaymentStatus;
  forma_pagamento: PaymentMethod;
  subtotal: number;
  taxa_entrega: number;
  desconto: number;
  total: number;
  troco_para: number | null;
  observacoes: string | null;
  cliente_nome: string;
  cliente_telefone: string | null;
  cliente_whatsapp: string | null;
  endereco_entrega: Address | null;
  previsao_entrega: string | null;
  cancelado_motivo: string | null;
  saiu_em: string | null;
  entregue_em: string | null;
  cancelado_em: string | null;
  created_at: string;
  updated_at: string;
};

export type OrderInsert = InsertOf<OrderRow, "cliente_id" | "cliente_nome">;
export type OrderUpdate = Partial<OrderRow>;

export type OrderItemRow = {
  id: string;
  order_id: string;
  product_id: string | null;
  nome_produto: string;
  preco_unitario: number;
  quantidade: number;
  adicionais: OrderItemAddon[];
  total_adicionais: number;
  total: number;
  observacao: string | null;
  created_at: string;
};

export type OrderItemInsert = InsertOf<
  OrderItemRow,
  "order_id" | "nome_produto" | "preco_unitario" | "quantidade" | "total"
>;
export type OrderItemUpdate = Partial<OrderItemRow>;

export type OrderStatusHistoryRow = {
  id: string;
  order_id: string;
  status: OrderStatus;
  alterado_por: string | null;
  observacao: string | null;
  created_at: string;
};

export type OrderStatusHistoryInsert = InsertOf<
  OrderStatusHistoryRow,
  "order_id" | "status"
>;
export type OrderStatusHistoryUpdate = Partial<OrderStatusHistoryRow>;

// ============================================================================
// PAYLOADS E RESULTADOS DAS FUNÇÕES (RPC)
// ============================================================================
export type PublicMenuAddon = {
  id: string;
  nome: string;
  descricao: string | null;
  preco: number;
  max_por_item: number;
};

export type PublicMenuProduct = {
  id: string;
  slug: string;
  nome: string;
  descricao: string | null;
  preco: number;
  preco_original: number;
  imagem_url: string | null;
  emoji: string;
  destaque: boolean;
  tag: string | null;
  adicionais: PublicMenuAddon[];
};

export type PublicMenuCategory = {
  id: string;
  slug: string;
  nome: string;
  descricao: string | null;
  emoji: string;
  ordem: number;
  produtos: PublicMenuProduct[];
};

export type CreateOrderItemPayload = {
  produto_id: string;
  quantidade: number;
  adicionais?: string[];
  observacao?: string;
};

export type CreateOrderPayload = {
  tipo: OrderType;
  forma_pagamento: PaymentMethod;
  observacoes?: string;
  troco_para?: number;
  endereco?: Address;
  itens: CreateOrderItemPayload[];
};

export type CreateOrderResult = {
  pedido_id: string;
  numero: number;
  subtotal: number;
  taxa_entrega: number;
  total: number;
  previsao_min: number;
  previsao_max: number;
};

export type SetOrderStatusResult = {
  pedido_id: string;
  numero: number;
  status: OrderStatus;
};

export type AdminMetrics = {
  periodo_inicio: string;
  periodo_fim: string;
  pedidos: number;
  faturamento: number;
  ticket_medio: number;
  em_andamento: number;
  concluidos: number;
  cancelados: number;
};

// ============================================================================
// BANCO (compatível com createClient<Database>)
// ============================================================================
export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: ProfileRow;
        Insert: ProfileInsert;
        Update: ProfileUpdate;
        Relationships: [];
      };
      categories: {
        Row: CategoryRow;
        Insert: CategoryInsert;
        Update: CategoryUpdate;
        Relationships: [];
      };
      products: {
        Row: ProductRow;
        Insert: ProductInsert;
        Update: ProductUpdate;
        Relationships: [];
      };
      addons: {
        Row: AddonRow;
        Insert: AddonInsert;
        Update: AddonUpdate;
        Relationships: [];
      };
      product_addons: {
        Row: ProductAddonRow;
        Insert: ProductAddonInsert;
        Update: ProductAddonUpdate;
        Relationships: [];
      };
      delivery_settings: {
        Row: DeliverySettingsRow;
        Insert: DeliverySettingsInsert;
        Update: DeliverySettingsUpdate;
        Relationships: [];
      };
      orders: {
        Row: OrderRow;
        Insert: OrderInsert;
        Update: OrderUpdate;
        Relationships: [];
      };
      order_items: {
        Row: OrderItemRow;
        Insert: OrderItemInsert;
        Update: OrderItemUpdate;
        Relationships: [];
      };
      order_status_history: {
        Row: OrderStatusHistoryRow;
        Insert: OrderStatusHistoryInsert;
        Update: OrderStatusHistoryUpdate;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      is_admin: {
        Args: Record<string, never>;
        Returns: boolean;
      };
      get_public_menu: {
        Args: Record<string, never>;
        Returns: PublicMenuCategory[];
      };
      create_order: {
        Args: { p_payload: CreateOrderPayload };
        Returns: CreateOrderResult;
      };
      cancel_order: {
        Args: { p_order_id: string; p_motivo?: string | null };
        Returns: boolean;
      };
      set_order_status: {
        Args: {
          p_order_id: string;
          p_status: OrderStatus;
          p_observacao?: string | null;
        };
        Returns: SetOrderStatusResult;
      };
      admin_metrics: {
        Args: { p_from?: string; p_to?: string };
        Returns: AdminMetrics;
      };
      delete_my_account: {
        Args: Record<string, never>;
        Returns: undefined;
      };
    };
    Enums: {
      user_role: UserRole;
      order_status: OrderStatus;
      order_type: OrderType;
      payment_method: PaymentMethod;
      payment_status: PaymentStatus;
    };
    CompositeTypes: Record<string, never>;
  };
};
