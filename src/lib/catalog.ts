import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import {
  ADDONS,
  CATEGORIES,
  PRODUCTS,
  PRODUCT_ADDONS_BY_CATEGORY,
} from "@/data/menu";
import type { Addon, AddonInput, Category, Product, ProductInput } from "@/types";
import { uniqueSlug } from "@/lib/utils";

export const PRODUCT_IMAGE_BUCKET = "product-images";
export const DEMO_CATALOG_KEY = "brasa:catalog:v1";

const DEMO_CATALOG_VERSION = 1;
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = [
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/avif",
];

export interface CatalogState {
  categories: Category[];
  products: Product[];
  addons: Addon[];
}

type DemoProduct = Omit<Product, "adicionais">;

interface DemoSnapshot {
  version: number;
  categories: Category[];
  products: DemoProduct[];
  addons: Addon[];
  productAddons: Record<string, string[]>;
}

function makeId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `id-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function stripProduct(product: Product): DemoProduct {
  const { adicionais: _adicionais, ...rest } = product;
  return { ...rest, slug: product.slug ?? product.id };
}

function sortByOrder<T extends { ordem?: number }>(items: T[]) {
  return [...items].sort((a, b) => (a.ordem ?? 0) - (b.ordem ?? 0));
}

function buildInitialDemoSnapshot(): DemoSnapshot {
  const products = PRODUCTS.map(stripProduct);
  return {
    version: DEMO_CATALOG_VERSION,
    categories: CATEGORIES.map((category) => ({ ...category })),
    products,
    addons: ADDONS.map((addon) => ({ ...addon })),
    productAddons: Object.fromEntries(
      products.map((product) => [
        product.id,
        [...(PRODUCT_ADDONS_BY_CATEGORY[product.categoria] ?? [])],
      ]),
    ),
  };
}

function isDemoSnapshot(value: unknown): value is DemoSnapshot {
  if (!value || typeof value !== "object") return false;
  const snapshot = value as Partial<DemoSnapshot>;
  return (
    snapshot.version === DEMO_CATALOG_VERSION &&
    Array.isArray(snapshot.categories) &&
    Array.isArray(snapshot.products) &&
    Array.isArray(snapshot.addons) &&
    Boolean(snapshot.productAddons) &&
    typeof snapshot.productAddons === "object"
  );
}

function readDemoSnapshot(): DemoSnapshot {
  try {
    const raw = localStorage.getItem(DEMO_CATALOG_KEY);
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      if (isDemoSnapshot(parsed)) return parsed;
    }
  } catch {
    // Snapshot inválido — recria abaixo.
  }

  const initial = buildInitialDemoSnapshot();
  try {
    localStorage.setItem(DEMO_CATALOG_KEY, JSON.stringify(initial));
  } catch {
    // Armazenamento indisponível — segue em memória.
  }
  return initial;
}

function writeDemoSnapshot(snapshot: DemoSnapshot) {
  try {
    localStorage.setItem(DEMO_CATALOG_KEY, JSON.stringify(snapshot));
  } catch {
    throw new Error(
      "Não foi possível salvar o cardápio no navegador. A imagem pode ser grande demais; tente uma foto menor.",
    );
  }
}

function resolveDemoSnapshot(snapshot: DemoSnapshot): CatalogState {
  const addonById = new Map(snapshot.addons.map((addon) => [addon.id, addon]));

  return {
    categories: sortByOrder(snapshot.categories),
    addons: sortByOrder(snapshot.addons),
    products: sortByOrder(
      snapshot.products.map((product) => ({
        ...product,
        adicionais: (snapshot.productAddons[product.id] ?? [])
          .map((addonId) => addonById.get(addonId))
          .filter((addon): addon is Addon => Boolean(addon)),
      })),
    ),
  };
}

export function loadDemoCatalog(): CatalogState {
  return resolveDemoSnapshot(readDemoSnapshot());
}

export function resetDemoCatalog() {
  try {
    localStorage.removeItem(DEMO_CATALOG_KEY);
  } catch {
    // Ignora ambientes sem localStorage.
  }
}

function nextOrder(items: Array<{ ordem?: number }>) {
  return items.reduce((max, item) => Math.max(max, item.ordem ?? 0), 0) + 1;
}

// ============================================================================
// MODO DEMO — CRUD local
// ============================================================================
export function demoCreateProduct(input: ProductInput) {
  const snapshot = readDemoSnapshot();
  const id = makeId();
  const slug = uniqueSlug(
    input.nome,
    snapshot.products.map((product) => product.slug ?? product.id),
  );
  const sameCategory = snapshot.products.filter(
    (product) => product.categoria === input.categoria,
  );

  snapshot.products.push({
    id,
    slug,
    nome: input.nome.trim(),
    descricao: input.descricao.trim(),
    preco: input.preco,
    precoPromocional: input.precoPromocional ?? null,
    categoria: input.categoria,
    emoji: input.emoji || "🍢",
    imagem: input.imagem?.trim() || undefined,
    destaque: input.destaque,
    tag: input.tag?.trim() || undefined,
    ativo: input.ativo,
    ordem: nextOrder(sameCategory),
  });
  snapshot.productAddons[id] = input.addonIds.filter((addonId) =>
    snapshot.addons.some((addon) => addon.id === addonId),
  );
  writeDemoSnapshot(snapshot);
  return id;
}

export function demoUpdateProduct(id: string, input: ProductInput) {
  const snapshot = readDemoSnapshot();
  const index = snapshot.products.findIndex((product) => product.id === id);
  if (index < 0) throw new Error("Produto não encontrado.");

  const current = snapshot.products[index];
  snapshot.products[index] = {
    ...current,
    nome: input.nome.trim(),
    descricao: input.descricao.trim(),
    preco: input.preco,
    precoPromocional: input.precoPromocional ?? null,
    categoria: input.categoria,
    emoji: input.emoji || "🍢",
    imagem: input.imagem?.trim() || undefined,
    destaque: input.destaque,
    tag: input.tag?.trim() || undefined,
    ativo: input.ativo,
  };
  snapshot.productAddons[id] = input.addonIds.filter((addonId) =>
    snapshot.addons.some((addon) => addon.id === addonId),
  );
  writeDemoSnapshot(snapshot);
}

export function demoToggleProduct(id: string) {
  const snapshot = readDemoSnapshot();
  const product = snapshot.products.find((item) => item.id === id);
  if (!product) throw new Error("Produto não encontrado.");
  product.ativo = !product.ativo;
  writeDemoSnapshot(snapshot);
}

export function demoDeleteProduct(id: string) {
  const snapshot = readDemoSnapshot();
  snapshot.products = snapshot.products.filter((product) => product.id !== id);
  delete snapshot.productAddons[id];
  writeDemoSnapshot(snapshot);
}

export function demoCreateAddon(input: AddonInput) {
  const snapshot = readDemoSnapshot();
  const id = makeId();
  snapshot.addons.push({
    id,
    nome: input.nome.trim(),
    descricao: input.descricao.trim(),
    preco: input.preco,
    maxPorItem: input.maxPorItem,
    ativo: input.ativo,
    ordem: nextOrder(snapshot.addons),
  });
  writeDemoSnapshot(snapshot);
  return id;
}

export function demoUpdateAddon(id: string, input: AddonInput) {
  const snapshot = readDemoSnapshot();
  const addon = snapshot.addons.find((item) => item.id === id);
  if (!addon) throw new Error("Adicional não encontrado.");
  addon.nome = input.nome.trim();
  addon.descricao = input.descricao.trim();
  addon.preco = input.preco;
  addon.maxPorItem = input.maxPorItem;
  addon.ativo = input.ativo;
  writeDemoSnapshot(snapshot);
}

export function demoToggleAddon(id: string) {
  const snapshot = readDemoSnapshot();
  const addon = snapshot.addons.find((item) => item.id === id);
  if (!addon) throw new Error("Adicional não encontrado.");
  addon.ativo = !addon.ativo;
  writeDemoSnapshot(snapshot);
}

export function demoDeleteAddon(id: string) {
  const snapshot = readDemoSnapshot();
  snapshot.addons = snapshot.addons.filter((addon) => addon.id !== id);
  for (const productId of Object.keys(snapshot.productAddons)) {
    snapshot.productAddons[productId] = snapshot.productAddons[productId].filter(
      (addonId) => addonId !== id,
    );
  }
  writeDemoSnapshot(snapshot);
}

export function demoSetProductAddons(productId: string, addonIds: string[]) {
  const snapshot = readDemoSnapshot();
  if (!snapshot.products.some((product) => product.id === productId)) {
    throw new Error("Produto não encontrado.");
  }
  snapshot.productAddons[productId] = addonIds.filter((addonId) =>
    snapshot.addons.some((addon) => addon.id === addonId),
  );
  writeDemoSnapshot(snapshot);
}

// ============================================================================
// SUPABASE — leitura e CRUD
// ============================================================================
function supabaseError(context: string, message: string) {
  return new Error(`${context}: ${message}`);
}

export async function fetchCatalogFromSupabase(): Promise<CatalogState> {
  if (!supabase) throw new Error("Supabase não configurado.");

  const [categoriesResult, productsResult, addonsResult, linksResult] =
    await Promise.all([
      supabase.from("categories").select("*").order("ordem", { ascending: true }),
      supabase.from("products").select("*").order("ordem", { ascending: true }),
      supabase.from("addons").select("*").order("ordem", { ascending: true }),
      supabase.from("product_addons").select("*"),
    ]);

  if (categoriesResult.error) {
    throw supabaseError("Não foi possível carregar as categorias", categoriesResult.error.message);
  }
  if (productsResult.error) {
    throw supabaseError("Não foi possível carregar os produtos", productsResult.error.message);
  }
  if (addonsResult.error) {
    throw supabaseError("Não foi possível carregar os adicionais", addonsResult.error.message);
  }
  if (linksResult.error) {
    throw supabaseError(
      "Não foi possível carregar os vínculos de adicionais",
      linksResult.error.message,
    );
  }

  const categories: Category[] = (categoriesResult.data ?? []).map((row) => ({
    id: row.id,
    slug: row.slug,
    label: row.nome,
    emoji: row.emoji,
    description: row.descricao ?? "",
    ativo: row.ativo,
    ordem: row.ordem,
  }));

  const addons: Addon[] = (addonsResult.data ?? []).map((row) => ({
    id: row.id,
    slug: row.slug,
    nome: row.nome,
    descricao: row.descricao ?? "",
    preco: Number(row.preco),
    maxPorItem: row.max_por_item,
    ativo: row.ativo,
    ordem: row.ordem,
  }));

  const categoryById = new Map(categories.map((category) => [category.id, category]));
  const addonById = new Map(addons.map((addon) => [addon.id, addon]));
  const linksByProduct = new Map<
    string,
    Array<{ addonId: string; preco: number | null; ativo: boolean }>
  >();

  for (const link of linksResult.data ?? []) {
    const list = linksByProduct.get(link.product_id) ?? [];
    list.push({
      addonId: link.addon_id,
      preco: link.preco_personalizado === null ? null : Number(link.preco_personalizado),
      ativo: link.ativo,
    });
    linksByProduct.set(link.product_id, list);
  }

  const products: Product[] = (productsResult.data ?? []).map((row) => {
    const category = categoryById.get(row.category_id);
    const productAddons = (linksByProduct.get(row.id) ?? [])
      .filter((link) => link.ativo)
      .map((link) => {
        const addon = addonById.get(link.addonId);
        if (!addon) return null;
        return { ...addon, preco: link.preco ?? addon.preco };
      })
      .filter((addon): addon is Addon => Boolean(addon));

    return {
      id: row.id,
      slug: row.slug,
      nome: row.nome,
      descricao: row.descricao ?? "",
      preco: Number(row.preco),
      precoPromocional:
        row.preco_promocional === null ? null : Number(row.preco_promocional),
      categoria: category?.slug ?? "",
      emoji: row.emoji,
      imagem: row.imagem_url ?? undefined,
      destaque: row.destaque,
      tag: row.tag ?? undefined,
      ativo: row.ativo,
      ordem: row.ordem,
      adicionais: productAddons,
    };
  });

  return { categories: sortByOrder(categories), products: sortByOrder(products), addons: sortByOrder(addons) };
}

function categoryIdFromSlug(state: CatalogState, slug: string) {
  const category = state.categories.find((item) => item.slug === slug);
  if (!category) throw new Error("Selecione uma categoria válida.");
  return category.id;
}

function productFields(input: ProductInput, state: CatalogState, ordem?: number) {
  return {
    category_id: categoryIdFromSlug(state, input.categoria),
    nome: input.nome.trim(),
    descricao: input.descricao.trim() || null,
    preco: input.preco,
    preco_promocional: input.precoPromocional ?? null,
    imagem_url: input.imagem?.trim() || null,
    emoji: input.emoji || "🍢",
    destaque: input.destaque,
    tag: input.tag?.trim() || null,
    ativo: input.ativo,
    ...(ordem === undefined ? {} : { ordem }),
  };
}

async function replaceProductAddons(productId: string, addonIds: string[]) {
  if (!supabase) throw new Error("Supabase não configurado.");

  const { error: deleteError } = await supabase
    .from("product_addons")
    .delete()
    .eq("product_id", productId);
  if (deleteError) {
    throw supabaseError("Não foi possível atualizar os adicionais", deleteError.message);
  }

  if (addonIds.length === 0) return;

  const { error: insertError } = await supabase.from("product_addons").insert(
    addonIds.map((addonId) => ({
      product_id: productId,
      addon_id: addonId,
      ativo: true,
    })),
  );
  if (insertError) {
    throw supabaseError("Não foi possível vincular os adicionais", insertError.message);
  }
}

export async function createProductInSupabase(input: ProductInput, state: CatalogState) {
  if (!supabase) throw new Error("Supabase não configurado.");

  const sameCategory = state.products.filter(
    (product) => product.categoria === input.categoria,
  );
  const slug = uniqueSlug(
    input.nome,
    state.products.map((product) => product.slug ?? product.id),
  );

  const { data, error } = await supabase
    .from("products")
    .insert({
      ...productFields(input, state, nextOrder(sameCategory)),
      slug,
    })
    .select("id")
    .single();

  if (error) throw supabaseError("Não foi possível criar o produto", error.message);
  await replaceProductAddons(data.id, input.addonIds);
  return data.id;
}

export async function updateProductInSupabase(
  id: string,
  input: ProductInput,
  state: CatalogState,
) {
  if (!supabase) throw new Error("Supabase não configurado.");

  const { error } = await supabase
    .from("products")
    .update(productFields(input, state))
    .eq("id", id);
  if (error) throw supabaseError("Não foi possível salvar o produto", error.message);
  await replaceProductAddons(id, input.addonIds);
}

export async function toggleProductInSupabase(id: string, state: CatalogState) {
  if (!supabase) throw new Error("Supabase não configurado.");
  const product = state.products.find((item) => item.id === id);
  if (!product) throw new Error("Produto não encontrado.");

  const { error } = await supabase
    .from("products")
    .update({ ativo: !product.ativo })
    .eq("id", id);
  if (error) throw supabaseError("Não foi possível alterar o status", error.message);
}

export async function deleteProductInSupabase(id: string) {
  if (!supabase) throw new Error("Supabase não configurado.");
  const { error } = await supabase.from("products").delete().eq("id", id);
  if (error) throw supabaseError("Não foi possível excluir o produto", error.message);
}

export async function createAddonInSupabase(input: AddonInput, state: CatalogState) {
  if (!supabase) throw new Error("Supabase não configurado.");
  const slug = uniqueSlug(
    input.nome,
    state.addons.map((addon) => addon.slug ?? addon.nome),
  );

  const { error } = await supabase.from("addons").insert({
    slug,
    nome: input.nome.trim(),
    descricao: input.descricao.trim() || null,
    preco: input.preco,
    max_por_item: input.maxPorItem,
    ativo: input.ativo,
    ordem: nextOrder(state.addons),
  });
  if (error) throw supabaseError("Não foi possível criar o adicional", error.message);
}

export async function updateAddonInSupabase(id: string, input: AddonInput) {
  if (!supabase) throw new Error("Supabase não configurado.");
  const { error } = await supabase
    .from("addons")
    .update({
      nome: input.nome.trim(),
      descricao: input.descricao.trim() || null,
      preco: input.preco,
      max_por_item: input.maxPorItem,
      ativo: input.ativo,
    })
    .eq("id", id);
  if (error) throw supabaseError("Não foi possível salvar o adicional", error.message);
}

export async function toggleAddonInSupabase(id: string, state: CatalogState) {
  if (!supabase) throw new Error("Supabase não configurado.");
  const addon = state.addons.find((item) => item.id === id);
  if (!addon) throw new Error("Adicional não encontrado.");

  const { error } = await supabase
    .from("addons")
    .update({ ativo: !addon.ativo })
    .eq("id", id);
  if (error) throw supabaseError("Não foi possível alterar o status", error.message);
}

export async function deleteAddonInSupabase(id: string) {
  if (!supabase) throw new Error("Supabase não configurado.");
  const { error } = await supabase.from("addons").delete().eq("id", id);
  if (error) throw supabaseError("Não foi possível excluir o adicional", error.message);
}

export async function setProductAddonsInSupabase(productId: string, addonIds: string[]) {
  await replaceProductAddons(productId, addonIds);
}

// ============================================================================
// IMAGENS
// ============================================================================
async function loadImageElement(file: File) {
  const url = URL.createObjectURL(file);
  try {
    return await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error("Não foi possível ler a imagem selecionada."));
      image.src = url;
    });
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function optimizeImage(file: File) {
  if (!ALLOWED_IMAGE_TYPES.includes(file.type.toLowerCase())) {
    throw new Error("Use uma imagem JPG, PNG, WebP ou AVIF.");
  }
  if (file.size > MAX_IMAGE_BYTES) {
    throw new Error("A imagem deve ter no máximo 5 MB.");
  }

  const image = await loadImageElement(file);
  const maxDimension = 1200;
  const scale = Math.min(1, maxDimension / Math.max(image.width, image.height));
  const width = Math.max(1, Math.round(image.width * scale));
  const height = Math.max(1, Math.round(image.height * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Não foi possível processar a imagem.");
  context.drawImage(image, 0, 0, width, height);

  const dataUrl = canvas.toDataURL("image/webp", 0.82);
  const blob = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob(resolve, "image/webp", 0.82);
  });
  if (!blob) throw new Error("Não foi possível otimizar a imagem.");

  return { blob, dataUrl };
}

export async function uploadProductImage(file: File): Promise<string> {
  const { blob, dataUrl } = await optimizeImage(file);

  if (!isSupabaseConfigured || !supabase) {
    return dataUrl;
  }

  const extension = blob.type === "image/png" ? "png" : "webp";
  const path = `${new Date().toISOString().slice(0, 10)}/${makeId()}.${extension}`;
  const { error } = await supabase.storage
    .from(PRODUCT_IMAGE_BUCKET)
    .upload(path, blob, {
      contentType: blob.type || "image/webp",
      cacheControl: "31536000",
      upsert: false,
    });

  if (error) {
    if (/bucket/i.test(error.message)) {
      throw new Error(
        "Bucket product-images não encontrado. Execute supabase/storage.sql no Supabase.",
      );
    }
    throw new Error(`Falha no upload da imagem: ${error.message}`);
  }

  const { data } = supabase.storage.from(PRODUCT_IMAGE_BUCKET).getPublicUrl(path);
  return data.publicUrl;
}

export function catalogErrorMessage(error: unknown) {
  if (error instanceof Error && error.message) return error.message;
  return "Não foi possível concluir a operação. Tente novamente.";
}
