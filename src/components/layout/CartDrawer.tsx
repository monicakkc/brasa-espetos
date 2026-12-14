import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2, Truck, X } from "lucide-react";
import { useCart } from "@/contexts/CartContext";
import { useAuth } from "@/contexts/AuthContext";
import { ProductImage } from "@/components/menu/ProductImage";
import { Button } from "@/components/ui/Button";
import { formatCurrency } from "@/lib/utils";
import { useCatalog } from "@/contexts/CatalogContext";

export function CartDrawer() {
  const {
    items,
    count,
    subtotal,
    isOpen,
    closeCart,
    removeItem,
    setQuantity,
    clear,
  } = useCart();
  const { user } = useAuth();
  const { restaurantSettings } = useCatalog();
  const navigate = useNavigate();

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeCart();
    };
    document.addEventListener("keydown", onKeyDown);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previous;
    };
  }, [isOpen, closeCart]);

  const missingForMinimum = Math.max(0, restaurantSettings.pedidoMinimo - subtotal);

  const goToCheckout = () => {
    closeCart();
    if (user) {
      navigate("/checkout");
    } else {
      navigate("/login?redirect=%2Fcheckout");
    }
  };

  return (
    <div
      className={isOpen ? "fixed inset-0 z-50" : "pointer-events-none fixed inset-0 z-50"}
      aria-hidden={!isOpen}
    >
      <button
        type="button"
        tabIndex={isOpen ? 0 : -1}
        aria-label="Fechar carrinho"
        onClick={closeCart}
        className={`absolute inset-0 bg-carvao-950/60 backdrop-blur-[2px] transition-opacity duration-300 ${
          isOpen ? "opacity-100" : "opacity-0"
        }`}
      />

      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Seu carrinho"
        className={`absolute right-0 top-0 flex h-full w-full max-w-md flex-col bg-creme shadow-float transition-transform duration-300 ease-out ${
          isOpen ? "visible translate-x-0" : "invisible translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between border-b border-carvao-200 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-brasa-100 text-brasa-700">
              <ShoppingBag className="h-[18px] w-[18px]" strokeWidth={2} />
            </span>
            <div>
              <h2 className="font-display text-lg font-bold leading-tight text-carvao-950">
                Seu pedido
              </h2>
              <p className="text-xs text-carvao-500">
                {count === 0 ? "Carrinho vazio" : `${count} ${count === 1 ? "item" : "itens"}`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={closeCart}
            aria-label="Fechar carrinho"
            className="grid h-9 w-9 place-items-center rounded-lg text-carvao-500 transition hover:bg-carvao-100 hover:text-carvao-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
            <div className="grid h-20 w-20 place-items-center rounded-3xl bg-carvao-100 text-4xl">
              🍢
            </div>
            <h3 className="mt-5 font-display text-xl font-bold text-carvao-950">
              Sua brasa está vazia
            </h3>
            <p className="mt-1.5 max-w-xs text-sm leading-relaxed text-carvao-500">
              Escolha seus espetinhos favoritos no cardápio e monte o pedido.
            </p>
            <Button
              className="mt-6"
              onClick={() => {
                closeCart();
                navigate("/");
                window.setTimeout(() => {
                  document.getElementById("menu")?.scrollIntoView({ behavior: "smooth" });
                }, 60);
              }}
            >
              Ver cardápio
            </Button>
          </div>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto px-5 py-4">
              <ul className="space-y-4">
                {items.map((item) => (
                  <li key={item.id} className="flex gap-3">
                    <ProductImage
                      product={item.product}
                      className="h-[70px] w-[70px] shrink-0 rounded-xl"
                      emojiClassName="text-2xl"
                    />
                    <div className="flex min-w-0 flex-1 flex-col">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-carvao-950">
                            {item.product.nome}
                          </p>
                          <p className="mt-0.5 text-xs text-carvao-500">
                            {formatCurrency(item.unitPrice)} cada
                          </p>
                          {item.addons.length > 0 ? (
                            <ul className="mt-1 space-y-0.5">
                              {item.addons.map((addon) => (
                                <li
                                  key={addon.id}
                                  className="text-[11px] leading-snug text-carvao-400"
                                >
                                  + {addon.quantidade > 1 ? `${addon.quantidade}x ` : ""}
                                  {addon.nome}
                                </li>
                              ))}
                            </ul>
                          ) : null}
                          {item.observacao ? (
                            <p className="mt-1 line-clamp-2 text-[11px] italic leading-snug text-carvao-400">
                              “{item.observacao}”
                            </p>
                          ) : null}
                        </div>
                        <button
                          type="button"
                          onClick={() => removeItem(item.id)}
                          aria-label={`Remover ${item.product.nome}`}
                          className="grid h-7 w-7 shrink-0 place-items-center rounded-md text-carvao-400 transition hover:bg-vinho-50 hover:text-vinho-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <div className="mt-auto flex items-center justify-between pt-2">
                        <div className="flex items-center rounded-lg border border-carvao-200 bg-white">
                          <button
                            type="button"
                            onClick={() => setQuantity(item.id, item.quantity - 1)}
                            aria-label={`Diminuir quantidade de ${item.product.nome}`}
                            className="grid h-8 w-8 place-items-center text-carvao-500 transition hover:text-carvao-950"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="w-7 text-center text-sm font-semibold tabular-nums">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => setQuantity(item.id, item.quantity + 1)}
                            aria-label={`Aumentar quantidade de ${item.product.nome}`}
                            className="grid h-8 w-8 place-items-center text-carvao-500 transition hover:text-carvao-950"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <span className="text-sm font-bold text-carvao-950">
                          {formatCurrency(item.unitPrice * item.quantity)}
                        </span>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>

              <button
                type="button"
                onClick={clear}
                className="mt-5 text-xs font-medium text-carvao-400 underline-offset-2 hover:text-vinho-600 hover:underline"
              >
                Limpar carrinho
              </button>
            </div>

            <div className="border-t border-carvao-200 bg-white px-5 pb-5 pt-4 safe-bottom">
              {missingForMinimum > 0 ? (
                <div className="mb-4 rounded-xl bg-brasa-50 px-3.5 py-2.5 text-xs font-medium text-brasa-800">
                  Faltam <strong>{formatCurrency(missingForMinimum)}</strong> para o pedido
                  mínimo de {formatCurrency(restaurantSettings.pedidoMinimo)}.
                </div>
              ) : (
                <div className="mb-4 flex items-center gap-2 rounded-xl bg-success-50 px-3.5 py-2.5 text-xs font-medium text-success-800">
                  <Truck className="h-4 w-4" />
                  Pedido mínimo atingido! Entrega em até 55 min.
                </div>
              )}

              <div className="flex items-center justify-between text-sm">
                <span className="text-carvao-500">Subtotal</span>
                <span className="font-semibold text-carvao-950">{formatCurrency(subtotal)}</span>
              </div>
              <p className="mt-1 text-[11px] leading-relaxed text-carvao-400">
                Taxa de entrega e forma de pagamento são definidas na finalização.
              </p>

              <Button
                className="mt-4 w-full"
                size="lg"
                onClick={goToCheckout}
                disabled={subtotal < restaurantSettings.pedidoMinimo}
              >
                {user ? "Finalizar pedido" : "Entrar e finalizar"}
                <ArrowRight className="h-4 w-4" />
              </Button>
              {!user ? (
                <p className="mt-2 text-center text-[11px] text-carvao-400">
                  É necessário ter uma conta para finalizar o pedido.
                </p>
              ) : null}
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
