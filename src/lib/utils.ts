import { clsx, type ClassValue } from "clsx";
import type { OrderStatus, PaymentMethod, Product } from "@/types";

export function cn(...inputs: ClassValue[]) {
  return clsx(inputs);
}

export const onlyDigits = (value: string) => value.replace(/\D/g, "");

export function formatCurrency(value: number) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(value);
}

/** Preço efetivamente cobrado (promocional quando existir). */
export function productPrice(product: Pick<Product, "preco" | "precoPromocional">) {
  return product.precoPromocional ?? product.preco;
}

export function discountPercent(product: Pick<Product, "preco" | "precoPromocional">) {
  if (!product.precoPromocional || product.precoPromocional >= product.preco) return 0;
  return Math.round((1 - product.precoPromocional / product.preco) * 100);
}

/** Converte "12,90" / "12.90" / "R$ 12,90" em número. */
export function parsePrice(value: string): number {
  const normalized = value
    .replace(/[^\d,.-]/g, "")
    .replace(/\.(?=\d{3}(\D|$))/g, "")
    .replace(",", ".");
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : NaN;
}

export function formatPriceInput(value?: number | null) {
  if (value === null || value === undefined) return "";
  return value.toFixed(2).replace(".", ",");
}

/** Gera slug ASCII a partir do nome (sem acentos, espaços viram hífen). */
export function slugify(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

export function uniqueSlug(base: string, existing: Iterable<string>) {
  const used = new Set(existing);
  const root = slugify(base) || "item";
  if (!used.has(root)) return root;
  let index = 2;
  while (used.has(`${root}-${index}`)) index += 1;
  return `${root}-${index}`;
}

export function maskPhone(value: string) {
  const digits = onlyDigits(value).slice(0, 11);
  if (digits.length <= 2) return digits;
  if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  if (digits.length <= 10) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  }
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
}

export function maskCep(value: string) {
  const digits = onlyDigits(value).slice(0, 8);
  if (digits.length <= 5) return digits;
  return `${digits.slice(0, 5)}-${digits.slice(5)}`;
}

export function initials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function firstName(name: string) {
  return name.trim().split(/\s+/)[0] ?? "";
}

export function formatDate(value?: string) {
  if (!value) return "—";
  return new Intl.DateTimeFormat("pt-BR", { dateStyle: "short" }).format(new Date(value));
}

export function formatDateTime(value?: string | null) {
  if (!value) return "—";
  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(new Date(value));
}

export const PAYMENT_METHOD_LABEL: Record<PaymentMethod, string> = {
  pix: "Pix",
  cartao: "Cartão",
  dinheiro: "Dinheiro",
};

/** Tempo decorrido em texto curto (usado no Kanban). */
export function formatElapsed(value?: string | null) {
  if (!value) return "agora";
  const diff = Date.now() - new Date(value).getTime();
  if (!Number.isFinite(diff)) return "agora";
  const minutes = Math.max(0, Math.floor(diff / 60000));
  if (minutes < 1) return "agora";
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h${minutes % 60 ? `${minutes % 60}` : ""}`;
  const days = Math.floor(hours / 24);
  return `${days}d`;
}

export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  novo: "Novo pedido",
  preparando: "Em preparo",
  saindo: "Saiu para entrega",
  entregue: "Entregue",
  cancelado: "Cancelado",
};

export const ORDER_STATUS_STEP: Record<OrderStatus, number> = {
  novo: 0,
  preparando: 1,
  saindo: 2,
  entregue: 3,
  cancelado: -1,
};

export function orderStatusBadgeVariant(status: OrderStatus) {
  switch (status) {
    case "novo":
      return "warning" as const;
    case "preparando":
      return "ember" as const;
    case "saindo":
      return "default" as const;
    case "entregue":
      return "success" as const;
    case "cancelado":
      return "outline" as const;
  }
}
