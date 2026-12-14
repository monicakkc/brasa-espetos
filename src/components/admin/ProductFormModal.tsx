import { useEffect, useState } from "react";
import { Save } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Textarea } from "@/components/ui/Textarea";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { ImageUploader } from "@/components/admin/ImageUploader";
import { useCatalog } from "@/contexts/CatalogContext";
import { catalogErrorMessage } from "@/lib/catalog";
import { formatCurrency, formatPriceInput, parsePrice } from "@/lib/utils";
import type { Product } from "@/types";

interface ProductFormModalProps {
  open: boolean;
  product?: Product | null;
  onClose: () => void;
  onSaved: (message: string) => void;
}

export function ProductFormModal({ open, product, onClose, onSaved }: ProductFormModalProps) {
  const { categories, addons, createProduct, updateProduct } = useCatalog();
  const [nome, setNome] = useState("");
  const [descricao, setDescricao] = useState("");
  const [preco, setPreco] = useState("");
  const [precoPromocional, setPrecoPromocional] = useState("");
  const [categoria, setCategoria] = useState("");
  const [emoji, setEmoji] = useState("🍢");
  const [imagem, setImagem] = useState("");
  const [destaque, setDestaque] = useState(false);
  const [tag, setTag] = useState("");
  const [ativo, setAtivo] = useState(true);
  const [addonIds, setAddonIds] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setNome(product?.nome ?? "");
    setDescricao(product?.descricao ?? "");
    setPreco(formatPriceInput(product?.preco));
    setPrecoPromocional(formatPriceInput(product?.precoPromocional));
    setCategoria(product?.categoria ?? categories[0]?.slug ?? "");
    setEmoji(product?.emoji ?? "🍢");
    setImagem(product?.imagem ?? "");
    setDestaque(product?.destaque ?? false);
    setTag(product?.tag ?? "");
    setAtivo(product?.ativo ?? true);
    setAddonIds(product?.adicionais?.map((addon) => addon.id) ?? []);
    setError(null);
    setSaving(false);
  }, [open, product, categories]);

  const toggleAddon = (addonId: string) => {
    setAddonIds((current) =>
      current.includes(addonId)
        ? current.filter((id) => id !== addonId)
        : [...current, addonId],
    );
  };

  const handleSubmit = async () => {
    const parsedPrice = parsePrice(preco);
    const parsedPromo = precoPromocional.trim() ? parsePrice(precoPromocional) : null;

    if (nome.trim().length < 2) {
      setError("Informe um nome com pelo menos 2 caracteres.");
      return;
    }
    if (!categoria) {
      setError("Selecione uma categoria.");
      return;
    }
    if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
      setError("Informe um preço válido.");
      return;
    }
    if (
      parsedPromo !== null &&
      (!Number.isFinite(parsedPromo) || parsedPromo < 0 || parsedPromo >= parsedPrice)
    ) {
      setError("O preço promocional deve ser menor que o preço normal.");
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const input = {
        nome,
        descricao,
        preco: parsedPrice,
        precoPromocional: parsedPromo,
        categoria,
        emoji: emoji.trim() || "🍢",
        imagem,
        destaque,
        tag,
        ativo,
        addonIds,
      };
      if (product) await updateProduct(product.id, input);
      else await createProduct(input);
      onSaved(product ? "Produto atualizado." : "Produto criado.");
      onClose();
    } catch (submitError) {
      setError(catalogErrorMessage(submitError));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={product ? "Editar produto" : "Novo produto"}
      description="As alterações aparecem imediatamente no cardápio público."
      size="lg"
      footer={
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
          <label className="flex cursor-pointer items-center gap-2 text-sm text-carvao-700">
            <input
              type="checkbox"
              checked={ativo}
              onChange={(event) => setAtivo(event.target.checked)}
              className="h-4 w-4 rounded border-carvao-300 text-brasa-600 focus:ring-brasa-500"
            />
            Produto ativo no cardápio
          </label>
          <div className="flex flex-col-reverse gap-2 sm:flex-row">
            <Button variant="ghost" onClick={onClose} disabled={saving}>
              Cancelar
            </Button>
            <Button onClick={handleSubmit} loading={saving}>
              <Save className="h-4 w-4" />
              {product ? "Salvar alterações" : "Criar produto"}
            </Button>
          </div>
        </div>
      }
    >
      <div className="space-y-5 px-5 py-5 sm:px-6">
        {error ? (
          <div className="rounded-xl border border-vinho-200 bg-vinho-50 px-3.5 py-3 text-xs text-vinho-700">
            {error}
          </div>
        ) : null}

        <ImageUploader value={imagem} emoji={emoji} onChange={setImagem} />

        <div className="grid gap-4 sm:grid-cols-[1fr_9rem]">
          <Input
            label="Nome do produto"
            value={nome}
            onChange={(event) => setNome(event.target.value)}
            placeholder="Ex.: Espetinho de Picanha"
            maxLength={80}
          />
          <Input
            label="Emoji"
            value={emoji}
            onChange={(event) => setEmoji(event.target.value)}
            placeholder="🍢"
            maxLength={8}
            hint="Usado quando não há foto."
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <Select
            label="Categoria"
            value={categoria}
            onChange={(event) => setCategoria(event.target.value)}
            hint={categories.length === 0 ? "Cadastre uma categoria no banco." : undefined}
          >
            {categories.length === 0 ? <option value="">Sem categorias</option> : null}
            {categories.map((category) => (
              <option key={category.id} value={category.slug}>
                {category.emoji} {category.label}
                {category.ativo ? "" : " (inativa)"}
              </option>
            ))}
          </Select>
          <Input
            label="Preço"
            value={preco}
            onChange={(event) => setPreco(event.target.value)}
            placeholder="0,00"
            inputMode="decimal"
          />
          <Input
            label="Preço promocional"
            value={precoPromocional}
            onChange={(event) => setPrecoPromocional(event.target.value)}
            placeholder="Opcional"
            inputMode="decimal"
            hint="Deve ser menor que o preço."
          />
        </div>

        <Textarea
          label="Descrição"
          value={descricao}
          onChange={(event) => setDescricao(event.target.value)}
          placeholder="Conte o que vem no produto, o preparo e os acompanhamentos."
          rows={3}
          maxLength={240}
        />

        <div className="grid gap-4 sm:grid-cols-[1fr_1fr]">
          <Input
            label="Selo / tag"
            value={tag}
            onChange={(event) => setTag(event.target.value)}
            placeholder="Ex.: Mais pedido"
            maxLength={40}
          />
          <label className="flex cursor-pointer items-center gap-3 self-end rounded-xl border border-carvao-200 bg-creme/50 px-4 py-3">
            <input
              type="checkbox"
              checked={destaque}
              onChange={(event) => setDestaque(event.target.checked)}
              className="h-4 w-4 rounded border-carvao-300 text-brasa-600 focus:ring-brasa-500"
            />
            <span>
              <span className="block text-sm font-semibold text-carvao-900">
                Destacar no cardápio
              </span>
              <span className="block text-[11px] text-carvao-500">
                Exibe o selo de destaque no card.
              </span>
            </span>
          </label>
        </div>

        <div>
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-carvao-950">Adicionais disponíveis</h3>
              <p className="mt-0.5 text-[11px] text-carvao-500">
                Marque o que o cliente pode incluir neste produto.
              </p>
            </div>
            <Badge variant="outline" className="normal-case">
              {addonIds.length} selecionado{addonIds.length === 1 ? "" : "s"}
            </Badge>
          </div>

          {addons.length === 0 ? (
            <p className="mt-3 rounded-xl border border-dashed border-carvao-300 bg-creme/60 px-4 py-4 text-xs text-carvao-500">
              Nenhum adicional cadastrado. Use a aba <strong>Adicionais</strong> para criar.
            </p>
          ) : (
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {addons.map((addon) => {
                const checked = addonIds.includes(addon.id);
                return (
                  <label
                    key={addon.id}
                    className={`flex cursor-pointer items-start gap-3 rounded-xl border px-3.5 py-3 transition ${
                      checked
                        ? "border-brasa-300 bg-brasa-50/70"
                        : "border-carvao-200 bg-white hover:border-carvao-300"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleAddon(addon.id)}
                      className="mt-0.5 h-4 w-4 rounded border-carvao-300 text-brasa-600 focus:ring-brasa-500"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-1.5">
                        <span className="truncate text-xs font-semibold text-carvao-900">
                          {addon.nome}
                        </span>
                        {!addon.ativo ? (
                          <Badge variant="outline" className="px-1.5 py-0 text-[9px] normal-case">
                            inativo
                          </Badge>
                        ) : null}
                      </span>
                      <span className="mt-0.5 block text-[11px] text-carvao-500">
                        {formatCurrency(addon.preco)} · até {addon.maxPorItem}x
                      </span>
                    </span>
                  </label>
                );
              })}
            </div>
          )}
          <p className="mt-2 text-[11px] text-carvao-400">
            Adicionais inativos não aparecem para o cliente, mesmo vinculados.
          </p>
        </div>
      </div>
    </Modal>
  );
}
