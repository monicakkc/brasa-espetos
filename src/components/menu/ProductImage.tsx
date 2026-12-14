import { useState } from "react";
import type { Product } from "@/types";
import { cn } from "@/lib/utils";

interface ProductImageProps {
  product: Product;
  className?: string;
  emojiClassName?: string;
}

export function ProductImage({ product, className, emojiClassName }: ProductImageProps) {
  const [failed, setFailed] = useState(false);

  return (
    <div
      className={cn(
        "relative isolate overflow-hidden bg-gradient-to-br from-carvao-800 via-carvao-900 to-carvao-950",
        className,
      )}
    >
      <span
        className={cn(
          "absolute inset-0 grid place-items-center text-5xl opacity-90 grayscale-[20%]",
          emojiClassName,
        )}
        aria-hidden
      >
        {product.emoji}
      </span>
      {product.imagem && !failed ? (
        <img
          src={product.imagem}
          alt={product.nome}
          loading="lazy"
          onError={() => setFailed(true)}
          className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-[1.04]"
        />
      ) : null}
      <span className="pointer-events-none absolute inset-0 bg-gradient-to-t from-carvao-950/35 via-transparent to-transparent" />
    </div>
  );
}
