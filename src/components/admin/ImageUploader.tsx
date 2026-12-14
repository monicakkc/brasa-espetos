import { useRef, useState, type ChangeEvent } from "react";
import { ImagePlus, Loader2, Link2, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { useCatalog } from "@/contexts/CatalogContext";
import { catalogErrorMessage } from "@/lib/catalog";
import { cn } from "@/lib/utils";

interface ImageUploaderProps {
  value?: string;
  emoji: string;
  onChange: (value: string) => void;
}

export function ImageUploader({ value, emoji, onChange }: ImageUploaderProps) {
  const { uploadImage } = useCatalog();
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isDataUrl = Boolean(value?.startsWith("data:"));

  const handleFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setUploading(true);
    setError(null);
    try {
      const url = await uploadImage(file);
      onChange(url);
    } catch (uploadError) {
      setError(catalogErrorMessage(uploadError));
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-3 sm:flex-row">
        <div
          className={cn(
            "relative grid h-28 w-full shrink-0 place-items-center overflow-hidden rounded-xl border border-carvao-200 bg-carvao-950 sm:w-40",
          )}
        >
          {value ? (
            <img src={value} alt="Prévia do produto" className="h-full w-full object-cover" />
          ) : (
            <span className="text-4xl" aria-hidden>
              {emoji || "🍢"}
            </span>
          )}
          {uploading ? (
            <span className="absolute inset-0 grid place-items-center bg-carvao-950/70 text-creme">
              <Loader2 className="h-5 w-5 animate-spin" />
            </span>
          ) : null}
        </div>

        <div className="min-w-0 flex-1 space-y-2">
          <input
            ref={inputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/avif"
            onChange={handleFile}
            className="sr-only"
          />
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              loading={uploading}
              onClick={() => inputRef.current?.click()}
            >
              <ImagePlus className="h-4 w-4" />
              {value ? "Trocar foto" : "Enviar foto"}
            </Button>
            {value ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="text-vinho-600 hover:bg-vinho-50"
                onClick={() => onChange("")}
              >
                <Trash2 className="h-4 w-4" />
                Remover
              </Button>
            ) : null}
          </div>
          <p className="text-[11px] leading-relaxed text-carvao-400">
            JPG, PNG, WebP ou AVIF até 5 MB. A imagem é otimizada automaticamente.
          </p>
          {isDataUrl ? (
            <p className="text-[11px] font-medium text-success-700">
              Imagem carregada do dispositivo (modo demonstração).
            </p>
          ) : (
            <div className="relative">
              <Link2 className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-carvao-400" />
              <input
                type="url"
                value={value ?? ""}
                onChange={(event) => onChange(event.target.value)}
                placeholder="ou cole a URL de uma imagem"
                className="h-9 w-full rounded-lg border border-carvao-200 bg-white pl-8 pr-3 text-xs outline-none transition placeholder:text-carvao-400 focus:border-brasa-500 focus:ring-2 focus:ring-brasa-500/10"
              />
            </div>
          )}
        </div>
      </div>

      {error ? (
        <p className="rounded-lg border border-vinho-200 bg-vinho-50 px-3 py-2 text-xs text-vinho-700">
          {error}
        </p>
      ) : null}
    </div>
  );
}
