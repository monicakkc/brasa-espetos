export type Role = "admin" | "cliente";

export interface AppUser {
  id: string;
  nome: string;
  email: string;
  role: Role;
  telefone: string;
  whatsapp: string;
  cep: string;
  endereco: string;
  numero: string;
  complemento: string;
  bairro: string;
  cidade: string;
  estado: string;
  criadoEm?: string;
}

export interface RegisterInput {
  nome: string;
  email: string;
  telefone: string;
  whatsapp: string;
  cep: string;
  endereco: string;
  numero: string;
  complemento: string;
  bairro: string;
  cidade: string;
  estado: string;
  password: string;
}

/** Campos editáveis pelo cliente; e-mail e permissões não são alteráveis aqui. */
export type ProfileUpdateInput = Pick<
  AppUser,
  | "nome"
  | "telefone"
  | "whatsapp"
  | "cep"
  | "endereco"
  | "numero"
  | "complemento"
  | "bairro"
  | "cidade"
  | "estado"
>;

export interface RestaurantOperationsSettings {
  pedidoMinimo: number;
  taxaEntregaPadrao: number;
  horario: string;
  tempoEntregaMin: number;
  tempoEntregaMax: number;
}

/**
 * Slug da categoria. O banco permite novas categorias, por isso o tipo é
 * aberto — os slugs conhecidos do seed continuam sendo os usados na demonstração.
 */
export type ProductCategory = string;

export interface Category {
  id: string;
  slug: ProductCategory;
  label: string;
  emoji: string;
  description: string;
  ativo: boolean;
  ordem: number;
}

export interface Addon {
  id: string;
  slug?: string;
  nome: string;
  descricao: string;
  preco: number;
  maxPorItem: number;
  ativo: boolean;
  ordem: number;
}

export interface Product {
  id: string;
  slug?: string;
  nome: string;
  descricao: string;
  /** Preço cheio (sem promoção). */
  preco: number;
  precoPromocional?: number | null;
  categoria: ProductCategory;
  emoji: string;
  imagem?: string;
  destaque?: boolean;
  tag?: string;
  ativo?: boolean;
  ordem?: number;
  adicionais?: Addon[];
}

export interface AddonInput {
  nome: string;
  descricao: string;
  preco: number;
  maxPorItem: number;
  ativo: boolean;
}

export interface ProductInput {
  nome: string;
  descricao: string;
  preco: number;
  precoPromocional?: number | null;
  categoria: ProductCategory;
  emoji: string;
  imagem?: string;
  destaque: boolean;
  tag?: string;
  ativo: boolean;
  addonIds: string[];
}

export interface CartAddon {
  id: string;
  nome: string;
  preco: number;
  quantidade: number;
}

export interface CartItem {
  /** Identificador da linha do carrinho (produto + personalização). */
  id: string;
  product: Product;
  quantity: number;
  addons: CartAddon[];
  observacao: string;
  /** Preço unitário já com os adicionais. */
  unitPrice: number;
}

export interface Address {
  cep: string;
  endereco: string;
  numero: string;
  complemento?: string;
  bairro: string;
  cidade: string;
  estado: string;
}

export type OrderStatus = "novo" | "preparando" | "saindo" | "entregue" | "cancelado";
export type OrderType = "delivery" | "retirada";
export type PaymentMethod = "pix" | "cartao" | "dinheiro";
export type PaymentStatus = "pendente" | "pago" | "estornado";

export interface OrderAddonView {
  id: string;
  nome: string;
  preco: number;
  quantidade: number;
}

export interface OrderItemView {
  id: string;
  nomeProduto: string;
  precoUnitario: number;
  quantidade: number;
  adicionais: OrderAddonView[];
  observacao: string;
  total: number;
}

/**
 * Mensagem da integração simulada com o WhatsApp.
 * Em produção, o mesmo formato pode alimentar o histórico de envios
 * (por exemplo, em uma tabela `whatsapp_messages` ou em um Edge Function).
 */
export interface WhatsAppMessage {
  id: string;
  orderId: string;
  orderNumero: number;
  clienteId: string;
  clienteNome: string;
  clienteWhatsapp: string;
  status: OrderStatus;
  body: string;
  createdAt: string;
}

export interface OrderView {
  id: string;
  numero: number;
  clienteId: string;
  clienteNome: string;
  clienteWhatsapp: string;
  status: OrderStatus;
  statusPagamento: PaymentStatus;
  tipo: OrderType;
  formaPagamento: PaymentMethod;
  subtotal: number;
  taxaEntrega: number;
  total: number;
  observacoes: string;
  trocoPara: number | null;
  endereco: Address | null;
  criadoEm: string;
  previsaoEntrega: string | null;
  atualizadoEm?: string;
  saiuEm?: string | null;
  entregueEm?: string | null;
  canceladoEm?: string | null;
  itens: OrderItemView[];
}
