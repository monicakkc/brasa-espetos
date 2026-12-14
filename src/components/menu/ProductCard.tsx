import { Flame, Plus, SlidersHorizontal } from "lucide-react";
import type { Product } from "@/types";
import { ProductImage } from "./ProductImage";
import { Badge } from "@/components/ui/Badge";
import { discountPercent, formatCurrency, productPrice } from "@/lib/utils";

interface ProductCardProps {
  product: Product;
  onSelect: (product: Product) => void;
}

export function ProductCard({ product, onSelect }: ProductCardProps) {
  const price = productPrice(product);
  const discount = discountPercent(product);
  const addonCount = product.adicionais?.filter((addon) => addon.ativo).length ?? 0;

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-carvao-200/80 bg-white shadow-[0_1px_2px_rgba(20,16,13,0.04)] transition duration-300 hover:-translate-y-1 hover:border-carvao-300 hover:shadow-card">
      <div className="relative">
        <ProductImage product={product} className="aspect-[4/3] w-full" />
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          {product.destaque ? <Badge variant="dark">🔥 Destaque</Badge> : null}
          {product.tag ? <Badge variant="ember">{product.tag}</Badge> : null}
          {discount > 0 ? <Badge variant="success">-{discount}%</Badge> : null}
        </div>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <h3 className="font-display text-[17px] font-bold leading-snug tracking-tight text-carvao-950">
          {product.nome}
        </h3>
        <p className="mt-1.5 line-clamp-2 text-[13px] leading-relaxed text-carvao-500">
          {product.descricao}
        </p>

        {addonCount > 0 ? (
          <p className="mt-2 inline-flex items-center gap-1 text-[11px] font-medium text-carvao-400">
            <SlidersHorizontal className="h-3 w-3" />
            {addonCount} {addonCount === 1 ? "adicional disponível" : "adicionais disponíveis"}
          </p>
        ) : null}

        <div className="mt-auto flex items-end justify-between gap-3 pt-4">
          <div>
            {product.precoPromocional ? (
              <span className="block text-[11px] text-carvao-400 line-through">
                {formatCurrency(product.preco)}
              </span>
            ) : (
              <span className="text-[11px] font-medium uppercase tracking-wide text-carvao-400">
                a partir de
              </span>
            )}
            <p className="font-display text-lg font-extrabold leading-none text-carvao-950">
              {formatCurrency(price)}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onSelect(product)}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-carvao-950 px-4 text-sm font-semibold text-creme transition hover:bg-mel-400 hover:text-brasa-900 active:scale-[0.98]"
          >
            {addonCount > 0 ? (
              <>
                <Flame className="h-4 w-4" />
                Personalizar
              </>
            ) : (
              <>
                <Plus className="h-4 w-4" />
                Adicionar
              </>
            )}
          </button>
        </div>
      </div>
    </article>
  );
}
