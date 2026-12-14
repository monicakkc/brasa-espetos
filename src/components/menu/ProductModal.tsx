import { useEffect, useMemo, useState } from "react";
import { Minus, Plus, ShoppingBag } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Textarea } from "@/components/ui/Textarea";
import { ProductImage } from "@/components/menu/ProductImage";
import { useCart } from "@/contexts/CartContext";
import {
  discountPercent,
  formatCurrency,
  productPrice,
} from "@/lib/utils";
import type { CartAddon, Product } from "@/types";

interface ProductModalProps {
  product: Product | null;
  open: boolean;
  onClose: () => void;
  onAdded: (product: Product) => void;
}

export function ProductModal({ product, open, onClose, onAdded }: ProductModalProps) {
  const { addItem } = useCart();
  const [quantity, setQuantity] = useState(1);
  const [addonQuantities, setAddonQuantities] = useState<Record<string, number>>({});
  const [observacao, setObservacao] = useState("");

  useEffect(() => {
    if (!open) return;
    setQuantity(1);
    setAddonQuantities({});
    setObservacao("");
  }, [open, product?.id]);

  const activeAddons = useMemo(
    () => (product?.adicionais ?? []).filter((addon) => addon.ativo),
    [product],
  );

  const addonLines = useMemo<CartAddon[]>(
    () =>
      activeAddons
        .map((addon) => ({
          id: addon.id,
          nome: addon.nome,
          preco: addon.preco,
          quantidade: addonQuantities[addon.id] ?? 0,
        }))
        .filter((addon) => addon.quantidade > 0),
    [activeAddons, addonQuantities],
  );

  if (!product) return null;

  const basePrice = productPrice(product);
  const addonsTotal = addonLines.reduce(
    (total, addon) => total + addon.preco * addon.quantidade,
    0,
  );
  const unitPrice = basePrice + addonsTotal;
  const total = unitPrice * quantity;
  const promoPercent = discountPercent(product);

  const setAddonQuantity = (addonId: string, next: number, max: number) => {
    setAddonQuantities((current) => ({
      ...current,
      [addonId]: Math.min(max, Math.max(0, next)),
    }));
  };

  const handleAdd = () => {
    addItem(product, {
      quantity,
      addons: addonLines,
      observacao,
    });
    onAdded(product);
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Personalize seu pedido"
      description="Escolha a quantidade, os adicionais e deixe uma observação."
      size="lg"
      footer={
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="flex items-center justify-between gap-3 sm:justify-start">
            <div className="flex items-center rounded-xl border border-carvao-200 bg-white">
              <button
                type="button"
                onClick={() => setQuantity((current) => Math.max(1, current - 1))}
                aria-label="Diminuir quantidade"
                className="grid h-10 w-10 place-items-center text-carvao-500 transition hover:text-carvao-950"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="w-8 text-center text-sm font-bold tabular-nums text-carvao-950">
                {quantity}
              </span>
              <button
                type="button"
                onClick={() => setQuantity((current) => Math.min(50, current + 1))}
                aria-label="Aumentar quantidade"
                className="grid h-10 w-10 place-items-center text-carvao-500 transition hover:text-carvao-950"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
            <div className="sm:hidden">
              <p className="text-[10px] font-medium uppercase tracking-wide text-carvao-400">
                Total
              </p>
              <p className="font-display text-lg font-extrabold text-carvao-950">
                {formatCurrency(total)}
              </p>
            </div>
          </div>

          <div className="flex flex-1 items-center gap-3 sm:justify-end">
            <div className="hidden text-right sm:block">
              <p className="text-[10px] font-medium uppercase tracking-wide text-carvao-400">
                Total do item
              </p>
              <p className="font-display text-xl font-extrabold text-carvao-950">
                {formatCurrency(total)}
              </p>
            </div>
            <Button size="lg" className="flex-1 sm:flex-none" onClick={handleAdd}>
              <ShoppingBag className="h-4 w-4" />
              Adicionar · {formatCurrency(total)}
            </Button>
          </div>
        </div>
      }
    >
      <div>
        <div className="relative">
          <ProductImage product={product} className="aspect-[16/9] w-full" emojiClassName="text-7xl" />
          <div className="absolute left-4 top-4 flex flex-wrap gap-1.5">
            {product.destaque ? <Badge variant="dark">🔥 Destaque</Badge> : null}
            {product.tag ? <Badge variant="ember">{product.tag}</Badge> : null}
            {promoPercent > 0 ? (
              <Badge variant="success">-{promoPercent}%</Badge>
            ) : null}
          </div>
        </div>

        <div className="space-y-6 px-5 py-5 sm:px-6">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h3 className="font-display text-xl font-extrabold tracking-tight text-carvao-950">
                {product.nome}
              </h3>
              <p className="mt-1 text-sm leading-relaxed text-carvao-500">
                {product.descricao || "Preparado na brasa, do jeito da casa."}
              </p>
            </div>
            <div className="shrink-0 sm:text-right">
              {product.precoPromocional ? (
                <p className="text-xs text-carvao-400 line-through">
                  {formatCurrency(product.preco)}
                </p>
              ) : null}
              <p className="font-display text-xl font-extrabold text-brasa-700">
                {formatCurrency(basePrice)}
              </p>
            </div>
          </div>

          {activeAddons.length > 0 ? (
            <section>
              <div className="flex items-end justify-between gap-3">
                <div>
                  <h4 className="text-sm font-bold text-carvao-950">Adicionais</h4>
                  <p className="mt-0.5 text-[11px] text-carvao-500">
                    Deixe seu espeto ainda mais completo.
                  </p>
                </div>
                <Badge variant="outline" className="normal-case">
                  Opcional
                </Badge>
              </div>

              <div className="mt-3 divide-y divide-carvao-100 rounded-xl border border-carvao-200">
                {activeAddons.map((addon) => {
                  const value = addonQuantities[addon.id] ?? 0;
                  return (
                    <div key={addon.id} className="flex items-center gap-3 px-4 py-3">
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-carvao-900">{addon.nome}</p>
                        <p className="mt-0.5 text-[11px] text-carvao-500">
                          + {formatCurrency(addon.preco)}
                          {addon.maxPorItem > 1 ? ` · até ${addon.maxPorItem}x` : ""}
                        </p>
                      </div>
                      <div className="flex items-center rounded-lg border border-carvao-200 bg-white">
                        <button
                          type="button"
                          onClick={() =>
                            setAddonQuantity(addon.id, value - 1, addon.maxPorItem)
                          }
                          disabled={value === 0}
                          aria-label={`Remover ${addon.nome}`}
                          className="grid h-8 w-8 place-items-center text-carvao-500 transition hover:text-carvao-950 disabled:opacity-30"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="w-7 text-center text-xs font-bold tabular-nums text-carvao-950">
                          {value}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setAddonQuantity(addon.id, value + 1, addon.maxPorItem)
                          }
                          disabled={value >= addon.maxPorItem}
                          aria-label={`Adicionar ${addon.nome}`}
                          className="grid h-8 w-8 place-items-center text-carvao-500 transition hover:text-carvao-950 disabled:opacity-30"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          ) : null}

          <Textarea
            label="Observação do item"
            value={observacao}
            onChange={(event) => setObservacao(event.target.value)}
            placeholder="Ex.: sem cebola, ponto da carne mais passado, embalar separado..."
            rows={3}
            maxLength={180}
            hint="A cozinha recebe esta observação junto com o item."
          />
        </div>
      </div>
    </Modal>
  );
}
