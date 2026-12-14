import { useEffect, useState } from "react";
import { Save } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { Button } from "@/components/ui/Button";
import { useCatalog } from "@/contexts/CatalogContext";
import { catalogErrorMessage } from "@/lib/catalog";
import { formatPriceInput, parsePrice } from "@/lib/utils";
import type { Addon } from "@/types";

interface AddonFormModalProps {
  open: boolean;
  addon?: Addon | null;
  onClose: () => void;
  onSaved: (message: string) => void;
}

export function AddonFormModal({ open, addon, onClose, onSaved }: AddonFormModalProps) {
  const { createAddon, updateAddon } = useCatalog();
  const [nome, setNome] = useState("");
  const [descricao, setDescricao] = useState("");
  const [preco, setPreco] = useState("");
  const [maxPorItem, setMaxPorItem] = useState("1");
  const [ativo, setAtivo] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setNome(addon?.nome ?? "");
    setDescricao(addon?.descricao ?? "");
    setPreco(addon ? formatPriceInput(addon.preco) : "");
    setMaxPorItem(String(addon?.maxPorItem ?? 1));
    setAtivo(addon?.ativo ?? true);
    setError(null);
    setSaving(false);
  }, [open, addon]);

  const handleSubmit = async () => {
    const parsedPrice = parsePrice(preco);
    const parsedMax = Number(maxPorItem);

    if (nome.trim().length < 2) {
      setError("Informe um nome com pelo menos 2 caracteres.");
      return;
    }
    if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
      setError("Informe um preço válido (use 0 para adicional gratuito).");
      return;
    }
    if (!Number.isInteger(parsedMax) || parsedMax < 1 || parsedMax > 10) {
      setError("A quantidade máxima por item deve ficar entre 1 e 10.");
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const input = {
        nome,
        descricao,
        preco: parsedPrice,
        maxPorItem: parsedMax,
        ativo,
      };
      if (addon) await updateAddon(addon.id, input);
      else await createAddon(input);
      onSaved(addon ? "Adicional atualizado." : "Adicional criado.");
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
      title={addon ? "Editar adicional" : "Novo adicional"}
      description="Adicionais ficam disponíveis para os produtos que você vincular."
      footer={
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="ghost" onClick={onClose} disabled={saving}>
            Cancelar
          </Button>
          <Button onClick={handleSubmit} loading={saving}>
            <Save className="h-4 w-4" />
            {addon ? "Salvar alterações" : "Criar adicional"}
          </Button>
        </div>
      }
    >
      <div className="space-y-4 px-5 py-5 sm:px-6">
        {error ? (
          <div className="rounded-xl border border-vinho-200 bg-vinho-50 px-3.5 py-3 text-xs text-vinho-700">
            {error}
          </div>
        ) : null}

        <Input
          label="Nome do adicional"
          value={nome}
          onChange={(event) => setNome(event.target.value)}
          placeholder="Ex.: Farofa extra"
          maxLength={60}
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Preço"
            value={preco}
            onChange={(event) => setPreco(event.target.value)}
            placeholder="0,00"
            inputMode="decimal"
            hint="Use 0 para adicional gratuito."
          />
          <Input
            label="Máximo por item"
            type="number"
            min={1}
            max={10}
            value={maxPorItem}
            onChange={(event) => setMaxPorItem(event.target.value)}
            hint="Entre 1 e 10 unidades."
          />
        </div>

        <Textarea
          label="Descrição"
          value={descricao}
          onChange={(event) => setDescricao(event.target.value)}
          placeholder="Detalhe o adicional para o cliente."
          rows={3}
          maxLength={160}
        />

        <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-carvao-200 bg-creme/50 px-4 py-3">
          <input
            type="checkbox"
            checked={ativo}
            onChange={(event) => setAtivo(event.target.checked)}
            className="h-4 w-4 rounded border-carvao-300 text-brasa-600 focus:ring-brasa-500"
          />
          <span>
            <span className="block text-sm font-semibold text-carvao-900">Adicional ativo</span>
            <span className="block text-[11px] text-carvao-500">
              Inativos não aparecem no cardápio do cliente.
            </span>
          </span>
        </label>
      </div>
    </Modal>
  );
}
