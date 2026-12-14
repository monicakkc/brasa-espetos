import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { CartAddon, CartItem, Product } from "@/types";
import { productPrice } from "@/lib/utils";

const CART_KEY = "brasa:cart:v2";
const LEGACY_CART_KEY = "brasa:cart:v1";

interface AddItemOptions {
  quantity?: number;
  addons?: CartAddon[];
  observacao?: string;
}

interface CartContextValue {
  items: CartItem[];
  count: number;
  subtotal: number;
  isOpen: boolean;
  addItem: (product: Product, options?: AddItemOptions) => void;
  removeItem: (lineId: string) => void;
  setQuantity: (lineId: string, quantity: number) => void;
  clear: () => void;
  openCart: () => void;
  closeCart: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);

function makeLineId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `line-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function normalizeAddons(value: unknown): CartAddon[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((raw) => {
      if (!raw || typeof raw !== "object") return null;
      const addon = raw as Partial<CartAddon>;
      if (!addon.id || !addon.nome) return null;
      const quantidade = Math.max(0, Math.floor(Number(addon.quantidade ?? 0)));
      if (quantidade <= 0) return null;
      return {
        id: addon.id,
        nome: addon.nome,
        preco: Number(addon.preco ?? 0),
        quantidade,
      };
    })
    .filter((addon): addon is CartAddon => Boolean(addon));
}

function unitPriceFor(product: Product, addons: CartAddon[]) {
  return (
    productPrice(product) +
    addons.reduce((total, addon) => total + addon.preco * addon.quantidade, 0)
  );
}

function normalizeLine(raw: unknown): CartItem | null {
  if (!raw || typeof raw !== "object") return null;
  const item = raw as Partial<CartItem> & { product?: Product };
  if (!item.product?.id) return null;
  const quantity = Math.floor(Number(item.quantity ?? 0));
  if (!Number.isFinite(quantity) || quantity <= 0) return null;

  const addons = normalizeAddons(item.addons);
  return {
    id: typeof item.id === "string" && item.id ? item.id : makeLineId(),
    product: item.product,
    quantity,
    addons,
    observacao: typeof item.observacao === "string" ? item.observacao : "",
    unitPrice: unitPriceFor(item.product, addons),
  };
}

function readStoredCart(): CartItem[] {
  try {
    const raw = localStorage.getItem(CART_KEY);
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed
          .map(normalizeLine)
          .filter((item): item is CartItem => Boolean(item));
      }
    }

    // Migração transparente do carrinho da etapa 1 (sem personalização).
    const legacy = localStorage.getItem(LEGACY_CART_KEY);
    if (legacy) {
      const parsed: unknown = JSON.parse(legacy);
      if (Array.isArray(parsed)) {
        const migrated = parsed
          .map(normalizeLine)
          .filter((item): item is CartItem => Boolean(item));
        if (migrated.length > 0) return migrated;
      }
    }
  } catch {
    // Armazenamento corrompido — começa vazio.
  }
  return [];
}

function addonsSignature(addons: CartAddon[]) {
  return [...addons]
    .sort((a, b) => a.id.localeCompare(b.id))
    .map((addon) => `${addon.id}:${addon.quantidade}`)
    .join("|");
}

function lineSignature(productId: string, addons: CartAddon[], observacao: string) {
  return `${productId}::${addonsSignature(addons)}::${observacao}`;
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>(readStoredCart);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(items));
      localStorage.removeItem(LEGACY_CART_KEY);
    } catch {
      // Armazenamento indisponível — o carrinho segue apenas em memória.
    }
  }, [items]);

  const addItem = useCallback((product: Product, options?: AddItemOptions) => {
    const quantity = Math.max(1, Math.floor(options?.quantity ?? 1));
    const addons = normalizeAddons(options?.addons);
    const observacao = options?.observacao?.trim() ?? "";
    const signature = lineSignature(product.id, addons, observacao);

    setItems((current) => {
      const existing = current.find(
        (item) => lineSignature(item.product.id, item.addons, item.observacao) === signature,
      );
      if (existing) {
        return current.map((item) =>
          item.id === existing.id ? { ...item, quantity: item.quantity + quantity } : item,
        );
      }
      return [
        ...current,
        {
          id: makeLineId(),
          product,
          quantity,
          addons,
          observacao,
          unitPrice: unitPriceFor(product, addons),
        },
      ];
    });
  }, []);

  const removeItem = useCallback((lineId: string) => {
    setItems((current) => current.filter((item) => item.id !== lineId));
  }, []);

  const setQuantity = useCallback((lineId: string, quantity: number) => {
    setItems((current) =>
      current
        .map((item) =>
          item.id === lineId ? { ...item, quantity: Math.max(0, quantity) } : item,
        )
        .filter((item) => item.quantity > 0),
    );
  }, []);

  const clear = useCallback(() => setItems([]), []);
  const openCart = useCallback(() => setIsOpen(true), []);
  const closeCart = useCallback(() => setIsOpen(false), []);

  const count = useMemo(
    () => items.reduce((total, item) => total + item.quantity, 0),
    [items],
  );
  const subtotal = useMemo(
    () => items.reduce((total, item) => total + item.unitPrice * item.quantity, 0),
    [items],
  );

  const value = useMemo<CartContextValue>(
    () => ({
      items,
      count,
      subtotal,
      isOpen,
      addItem,
      removeItem,
      setQuantity,
      clear,
      openCart,
      closeCart,
    }),
    [items, count, subtotal, isOpen, addItem, removeItem, setQuantity, clear, openCart, closeCart],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error("useCart deve ser usado dentro de CartProvider.");
  return context;
}
