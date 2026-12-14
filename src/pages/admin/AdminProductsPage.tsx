import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Flame,
  ImagePlus,
  Loader2,
  Package,
  Pencil,
  Plus,
  Search,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  UtensilsCrossed,
  X,
} from "lucide-react";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { ProductFormModal } from "@/components/admin/ProductFormModal";
import { AddonFormModal } from "@/components/admin/AddonFormModal";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Select } from "@/components/ui/Select";
import { ProductImage } from "@/components/menu/ProductImage";
import { useCatalog } from "@/contexts/CatalogContext";
import { catalogErrorMessage } from "@/lib/catalog";
import { cn, formatCurrency, productPrice } from "@/lib/utils";
import type { Addon, Product } from "@/types";

type Tab = "produtos" | "adicionais";
type StatusFilter = "todos" | "ativos" | "inativos";

interface Notice {
  type: "success" | "error";
  message: string;
}

function ActiveSwitch({
  checked,
  onChange,
  disabled,
  label,
}: {
  checked: boolean;
  onChange: () => void;
  disabled?: boolean;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      title={checked ? "Desativar" : "Ativar"}
      disabled={disabled}
      onClick={onChange}
      className={cn(
        "relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition disabled:opacity-50",
        checked ? "bg-success-500" : "bg-carvao-300",
      )}
    >
      <span
        className={cn(
          "absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow-sm transition",
          checked ? "translate-x-5" : "translate-x-0",
        )}
      />
    </button>
  );
}

function IconAction({
  label,
  onClick,
  children,
  danger,
  disabled,
}: {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
  danger?: boolean;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className={cn(
        "grid h-8 w-8 place-items-center rounded-lg text-carvao-400 transition disabled:opacity-40",
        danger
          ? "hover:bg-vinho-50 hover:text-vinho-600"
          : "hover:bg-carvao-100 hover:text-carvao-900",
      )}
    >
      {children}
    </button>
  );
}

export function AdminProductsPage() {
  const {
    products,
    categories,
    addons,
    loading,
    error,
    mode,
    toggleProductActive,
    deleteProduct,
    toggleAddonActive,
    deleteAddon,
  } = useCatalog();

  const [tab, setTab] = useState<Tab>("produtos");
  const [search, setSearch] = useState("");
  const [addonSearch, setAddonSearch] = useState("");
  const [category, setCategory] = useState("todas");
  const [status, setStatus] = useState<StatusFilter>("todos");
  const [productModal, setProductModal] = useState<{ open: boolean; product?: Product | null }>({
    open: false,
    product: null,
  });
  const [addonModal, setAddonModal] = useState<{ open: boolean; addon?: Addon | null }>({
    open: false,
    addon: null,
  });
  const [notice, setNotice] = useState<Notice | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  useEffect(() => {
    if (!notice || notice.type === "error") return;
    const timer = window.setTimeout(() => setNotice(null), 4000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const categoryBySlug = useMemo(
    () => new Map(categories.map((item) => [item.slug, item])),
    [categories],
  );

  const filteredProducts = useMemo(() => {
    const term = search.trim().toLowerCase();
    return products.filter((product) => {
      const matchesCategory = category === "todas" || product.categoria === category;
      const matchesStatus =
        status === "todos" ||
        (status === "ativos" ? product.ativo !== false : product.ativo === false);
      const matchesTerm =
        !term ||
        product.nome.toLowerCase().includes(term) ||
        product.descricao.toLowerCase().includes(term) ||
        product.tag?.toLowerCase().includes(term);
      return matchesCategory && matchesStatus && matchesTerm;
    });
  }, [products, search, category, status]);

  const filteredAddons = useMemo(() => {
    const term = addonSearch.trim().toLowerCase();
    return addons.filter(
      (addon) =>
        !term ||
        addon.nome.toLowerCase().includes(term) ||
        addon.descricao.toLowerCase().includes(term),
    );
  }, [addons, addonSearch]);

  const activeProducts = products.filter((product) => product.ativo !== false).length;
  const featured = products.filter((product) => product.destaque).length;
  const activeAddons = addons.filter((addon) => addon.ativo).length;

  const handleToggleProduct = async (product: Product) => {
    setBusy(`product:${product.id}`);
    setNotice(null);
    try {
      await toggleProductActive(product.id);
      setNotice({
        type: "success",
        message: `${product.nome} ${product.ativo === false ? "ativado" : "desativado"}.`,
      });
    } catch (toggleError) {
      setNotice({ type: "error", message: catalogErrorMessage(toggleError) });
    } finally {
      setBusy(null);
    }
  };

  const handleDeleteProduct = async (product: Product) => {
    const confirmed = window.confirm(
      `Excluir "${product.nome}"? Pedidos antigos mantêm o nome do item no histórico.`,
    );
    if (!confirmed) return;
    setBusy(`product:${product.id}`);
    setNotice(null);
    try {
      await deleteProduct(product.id);
      setNotice({ type: "success", message: "Produto excluído." });
    } catch (deleteError) {
      setNotice({ type: "error", message: catalogErrorMessage(deleteError) });
    } finally {
      setBusy(null);
    }
  };

  const handleToggleAddon = async (addon: Addon) => {
    setBusy(`addon:${addon.id}`);
    setNotice(null);
    try {
      await toggleAddonActive(addon.id);
      setNotice({
        type: "success",
        message: `${addon.nome} ${addon.ativo ? "desativado" : "ativado"}.`,
      });
    } catch (toggleError) {
      setNotice({ type: "error", message: catalogErrorMessage(toggleError) });
    } finally {
      setBusy(null);
    }
  };

  const handleDeleteAddon = async (addon: Addon) => {
    const confirmed = window.confirm(
      `Excluir "${addon.nome}"? Ele será removido dos produtos vinculados.`,
    );
    if (!confirmed) return;
    setBusy(`addon:${addon.id}`);
    setNotice(null);
    try {
      await deleteAddon(addon.id);
      setNotice({ type: "success", message: "Adicional excluído." });
    } catch (deleteError) {
      setNotice({ type: "error", message: catalogErrorMessage(deleteError) });
    } finally {
      setBusy(null);
    }
  };

  const isInitialLoading = loading && products.length === 0 && addons.length === 0;

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Cardápio"
        title="Produtos e adicionais"
        description="Busque, edite, ative e desative itens. Fotos, preços e adicionais são refletidos no cardápio do cliente."
        action={
          <Button
            size="sm"
            onClick={() =>
              tab === "produtos"
                ? setProductModal({ open: true, product: null })
                : setAddonModal({ open: true, addon: null })
            }
          >
            <Plus className="h-4 w-4" />
            {tab === "produtos" ? "Novo produto" : "Novo adicional"}
          </Button>
        }
      />

      {mode === "demo" ? (
        <div className="flex flex-col gap-3 rounded-2xl border border-brasa-200 bg-brasa-50 px-4 py-3.5 sm:flex-row sm:items-center">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-brasa-100 text-brasa-700">
            <Sparkles className="h-4 w-4" />
          </span>
          <div className="flex-1">
            <p className="text-sm font-semibold text-brasa-900">Editor no modo demonstração</p>
            <p className="mt-0.5 text-xs leading-relaxed text-brasa-800/80">
              As alterações ficam salvas neste navegador. Conecte o Supabase e execute{" "}
              <code className="rounded bg-white/70 px-1 py-0.5 font-mono text-[10px]">
                supabase/storage.sql
              </code>{" "}
              para gravar produtos e fotos na nuvem.
            </p>
          </div>
        </div>
      ) : (
        <div className="flex items-center gap-3 rounded-2xl border border-success-200 bg-success-50 px-4 py-3">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-success-700" />
          <p className="text-xs leading-relaxed text-success-800">
            Catálogo sincronizado com o Supabase. Fotos são enviadas para o bucket{" "}
            <code className="font-mono">product-images</code>.
          </p>
        </div>
      )}

      {error ? (
        <div className="flex items-start gap-3 rounded-2xl border border-vinho-200 bg-vinho-50 px-4 py-3.5">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-vinho-600" />
          <div className="flex-1">
            <p className="text-sm font-semibold text-vinho-900">
              Não foi possível carregar o catálogo do banco
            </p>
            <p className="mt-0.5 text-xs leading-relaxed text-vinho-800/80">
              {error} Exibindo o catálogo demonstrativo enquanto isso.
            </p>
          </div>
        </div>
      ) : null}

      {notice ? (
        <div
          role="status"
          className={cn(
            "flex items-start gap-3 rounded-2xl border px-4 py-3",
            notice.type === "success"
              ? "border-success-200 bg-success-50 text-success-800"
              : "border-vinho-200 bg-vinho-50 text-vinho-800",
          )}
        >
          {notice.type === "success" ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          ) : (
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          )}
          <p className="flex-1 text-xs font-medium leading-relaxed">{notice.message}</p>
          <button
            type="button"
            onClick={() => setNotice(null)}
            aria-label="Fechar aviso"
            className="grid h-6 w-6 place-items-center rounded-md hover:bg-black/5"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Itens no cardápio", value: products.length, icon: UtensilsCrossed },
          { label: "Produtos ativos", value: activeProducts, icon: Package },
          { label: "Adicionais ativos", value: activeAddons, icon: SlidersHorizontal },
          { label: "Em destaque", value: featured, icon: Flame },
        ].map((stat) => (
          <div
            key={stat.label}
            className="flex items-center gap-3 rounded-2xl border border-carvao-200 bg-white p-4"
          >
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-brasa-100 text-brasa-700">
              <stat.icon className="h-5 w-5" />
            </span>
            <div>
              <p className="font-display text-xl font-extrabold leading-none text-carvao-950">
                {stat.value}
              </p>
              <p className="mt-1 text-[11px] font-medium uppercase tracking-wide text-carvao-400">
                {stat.label}
              </p>
            </div>
          </div>
        ))}
      </div>

      <div className="flex w-full gap-1 rounded-xl border border-carvao-200 bg-white p-1 sm:w-fit">
        {(
          [
            { id: "produtos" as const, label: "Produtos", count: products.length },
            { id: "adicionais" as const, label: "Adicionais", count: addons.length },
          ]
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={cn(
              "flex flex-1 items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition sm:flex-none",
              tab === item.id
                ? "bg-carvao-950 text-creme"
                : "text-carvao-600 hover:bg-carvao-50 hover:text-carvao-950",
            )}
          >
            {item.label}
            <span
              className={cn(
                "rounded-full px-1.5 py-0.5 text-[10px]",
                tab === item.id ? "bg-white/15 text-creme/80" : "bg-carvao-100 text-carvao-500",
              )}
            >
              {item.count}
            </span>
          </button>
        ))}
      </div>

      {isInitialLoading ? (
        <div className="grid place-items-center rounded-2xl border border-carvao-200 bg-white px-6 py-20">
          <Loader2 className="h-7 w-7 animate-spin text-brasa-500" />
          <p className="mt-3 text-sm text-carvao-500">Carregando catálogo...</p>
        </div>
      ) : tab === "produtos" ? (
        <div className="overflow-hidden rounded-2xl border border-carvao-200 bg-white">
          <div className="flex flex-col gap-3 border-b border-carvao-100 p-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="relative w-full lg:max-w-xs">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-carvao-400" />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Buscar por nome, descrição ou tag..."
                aria-label="Buscar produto"
                className="h-10 w-full rounded-xl border border-carvao-200 bg-white pl-10 pr-3 text-sm outline-none transition placeholder:text-carvao-400 focus:border-brasa-500 focus:ring-4 focus:ring-brasa-500/10"
              />
            </div>

            <div className="flex flex-col gap-2 sm:flex-row">
              <Select
                value={category}
                onChange={(event) => setCategory(event.target.value)}
                aria-label="Filtrar por categoria"
                className="h-10"
                containerClassName="w-full sm:w-48"
              >
                <option value="todas">Todas as categorias</option>
                {categories.map((item) => (
                  <option key={item.id} value={item.slug}>
                    {item.emoji} {item.label}
                  </option>
                ))}
              </Select>
              <Select
                value={status}
                onChange={(event) => setStatus(event.target.value as StatusFilter)}
                aria-label="Filtrar por status"
                className="h-10"
                containerClassName="w-full sm:w-40"
              >
                <option value="todos">Todos os status</option>
                <option value="ativos">Somente ativos</option>
                <option value="inativos">Somente inativos</option>
              </Select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left">
              <thead>
                <tr className="border-b border-carvao-100 bg-creme/60 text-[10px] font-bold uppercase tracking-[0.14em] text-carvao-400">
                  <th className="px-5 py-3">Produto</th>
                  <th className="px-5 py-3">Categoria</th>
                  <th className="px-5 py-3">Preço</th>
                  <th className="px-5 py-3">Adicionais</th>
                  <th className="px-5 py-3">Ativo</th>
                  <th className="px-5 py-3 text-right">Ações</th>
                </tr>
              </thead>
              <tbody>
                {filteredProducts.map((product) => {
                  const productCategory = categoryBySlug.get(product.categoria);
                  const addonCount = product.adicionais?.length ?? 0;
                  const isBusy = busy === `product:${product.id}`;
                  const promo = product.precoPromocional ?? null;
                  return (
                    <tr
                      key={product.id}
                      className="border-b border-carvao-100 last:border-0 hover:bg-creme/40"
                    >
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">
                          <ProductImage
                            product={product}
                            className="h-11 w-11 shrink-0 rounded-lg"
                            emojiClassName="text-lg"
                          />
                          <div className="min-w-0">
                            <p className="flex items-center gap-1.5 truncate text-sm font-semibold text-carvao-950">
                              {product.nome}
                              {product.destaque ? (
                                <Flame className="h-3.5 w-3.5 shrink-0 text-brasa-500" />
                              ) : null}
                            </p>
                            <p className="mt-0.5 max-w-xs truncate text-[11px] text-carvao-400">
                              {product.descricao || "Sem descrição"}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3">
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-carvao-600">
                          <span>{productCategory?.emoji ?? "🍢"}</span>
                          {productCategory?.label ?? product.categoria}
                        </span>
                      </td>
                      <td className="px-5 py-3">
                        {promo ? (
                          <div>
                            <span className="block text-[10px] text-carvao-400 line-through">
                              {formatCurrency(product.preco)}
                            </span>
                            <span className="text-sm font-bold text-brasa-700">
                              {formatCurrency(promo)}
                            </span>
                          </div>
                        ) : (
                          <span className="text-sm font-bold text-carvao-950">
                            {formatCurrency(productPrice(product))}
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-3">
                        <Badge variant="outline" className="normal-case">
                          {addonCount} {addonCount === 1 ? "adicional" : "adicionais"}
                        </Badge>
                      </td>
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-2">
                          <ActiveSwitch
                            checked={product.ativo !== false}
                            onChange={() => void handleToggleProduct(product)}
                            disabled={isBusy}
                            label={`${product.ativo === false ? "Ativar" : "Desativar"} ${product.nome}`}
                          />
                          {isBusy ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin text-carvao-400" />
                          ) : (
                            <span className="text-[11px] text-carvao-400">
                              {product.ativo === false ? "Inativo" : "Ativo"}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-5 py-3">
                        <div className="flex justify-end gap-1">
                          <IconAction
                            label={`Editar ${product.nome}`}
                            onClick={() => setProductModal({ open: true, product })}
                          >
                            <Pencil className="h-4 w-4" />
                          </IconAction>
                          <IconAction
                            label={`Excluir ${product.nome}`}
                            onClick={() => void handleDeleteProduct(product)}
                            danger
                            disabled={isBusy}
                          >
                            <Trash2 className="h-4 w-4" />
                          </IconAction>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {filteredProducts.length === 0 ? (
            <div className="px-6 py-14 text-center">
              <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-creme text-2xl">
                🔥
              </div>
              <p className="mt-4 text-sm font-semibold text-carvao-900">
                Nenhum produto encontrado
              </p>
              <p className="mt-1 text-xs text-carvao-500">
                Ajuste a busca/filtros ou cadastre o primeiro item.
              </p>
              <Button
                size="sm"
                className="mt-4"
                onClick={() => setProductModal({ open: true, product: null })}
              >
                <Plus className="h-4 w-4" />
                Novo produto
              </Button>
            </div>
          ) : (
            <div className="flex items-center justify-between border-t border-carvao-100 px-5 py-3 text-[11px] text-carvao-400">
              <span>
                Exibindo {filteredProducts.length} de {products.length} produtos
              </span>
              <span>Preços em BRL</span>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-col gap-3 rounded-2xl border border-carvao-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative w-full sm:max-w-xs">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-carvao-400" />
              <input
                type="search"
                value={addonSearch}
                onChange={(event) => setAddonSearch(event.target.value)}
                placeholder="Buscar adicional..."
                aria-label="Buscar adicional"
                className="h-10 w-full rounded-xl border border-carvao-200 bg-white pl-10 pr-3 text-sm outline-none transition placeholder:text-carvao-400 focus:border-brasa-500 focus:ring-4 focus:ring-brasa-500/10"
              />
            </div>
            <p className="text-xs text-carvao-500">
              {activeAddons} de {addons.length} ativos
            </p>
          </div>

          {filteredAddons.length === 0 ? (
            <div className="rounded-2xl border border-carvao-200 bg-white px-6 py-14 text-center">
              <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-creme text-2xl">
                🧂
              </div>
              <p className="mt-4 text-sm font-semibold text-carvao-900">
                Nenhum adicional encontrado
              </p>
              <p className="mt-1 text-xs text-carvao-500">
                Crie adicionais e vincule aos produtos na edição de cada item.
              </p>
              <Button
                size="sm"
                className="mt-4"
                onClick={() => setAddonModal({ open: true, addon: null })}
              >
                <Plus className="h-4 w-4" />
                Novo adicional
              </Button>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {filteredAddons.map((addon) => {
                const linked = products.filter((product) =>
                  product.adicionais?.some((item) => item.id === addon.id),
                ).length;
                const isBusy = busy === `addon:${addon.id}`;
                return (
                  <article
                    key={addon.id}
                    className="flex flex-col rounded-2xl border border-carvao-200 bg-white p-5"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <h3 className="truncate font-display text-base font-bold text-carvao-950">
                            {addon.nome}
                          </h3>
                          {addon.ativo ? (
                            <Badge variant="success" className="normal-case">
                              Ativo
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="normal-case">
                              Inativo
                            </Badge>
                          )}
                        </div>
                        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-carvao-500">
                          {addon.descricao || "Sem descrição."}
                        </p>
                      </div>
                      <ActiveSwitch
                        checked={addon.ativo}
                        onChange={() => void handleToggleAddon(addon)}
                        disabled={isBusy}
                        label={`${addon.ativo ? "Desativar" : "Ativar"} ${addon.nome}`}
                      />
                    </div>

                    <dl className="mt-4 grid grid-cols-2 gap-2">
                      <div className="rounded-xl bg-creme/70 px-3 py-2">
                        <dt className="text-[10px] font-bold uppercase tracking-wide text-carvao-400">
                          Preço
                        </dt>
                        <dd className="mt-0.5 text-sm font-bold text-carvao-900">
                          {formatCurrency(addon.preco)}
                        </dd>
                      </div>
                      <div className="rounded-xl bg-creme/70 px-3 py-2">
                        <dt className="text-[10px] font-bold uppercase tracking-wide text-carvao-400">
                          Máximo
                        </dt>
                        <dd className="mt-0.5 text-sm font-bold text-carvao-900">
                          {addon.maxPorItem}x por item
                        </dd>
                      </div>
                    </dl>

                    <div className="mt-4 flex items-center justify-between gap-2 border-t border-carvao-100 pt-3">
                      <span className="text-[11px] text-carvao-400">
                        Vinculado a {linked} {linked === 1 ? "produto" : "produtos"}
                      </span>
                      <div className="flex gap-1">
                        <IconAction
                          label={`Editar ${addon.nome}`}
                          onClick={() => setAddonModal({ open: true, addon })}
                        >
                          <Pencil className="h-4 w-4" />
                        </IconAction>
                        <IconAction
                          label={`Excluir ${addon.nome}`}
                          onClick={() => void handleDeleteAddon(addon)}
                          danger
                          disabled={isBusy}
                        >
                          <Trash2 className="h-4 w-4" />
                        </IconAction>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          <div className="flex items-start gap-2 rounded-2xl border border-carvao-200 bg-white px-4 py-3 text-[11px] leading-relaxed text-carvao-500">
            <ImagePlus className="mt-0.5 h-3.5 w-3.5 shrink-0 text-carvao-300" />
            As fotos dos produtos são enviadas para o bucket público{" "}
            <code className="rounded bg-carvao-100 px-1 py-0.5 font-mono text-[10px]">
              product-images
            </code>
            . No modo demo, a imagem otimizada fica salva no navegador.
          </div>
        </div>
      )}

      <ProductFormModal
        open={productModal.open}
        product={productModal.product}
        onClose={() => setProductModal({ open: false, product: null })}
        onSaved={(message) => {
          setNotice({ type: "success", message });
          setTab("produtos");
        }}
      />

      <AddonFormModal
        open={addonModal.open}
        addon={addonModal.addon}
        onClose={() => setAddonModal({ open: false, addon: null })}
        onSaved={(message) => {
          setNotice({ type: "success", message });
          setTab("adicionais");
        }}
      />
    </div>
  );
}
