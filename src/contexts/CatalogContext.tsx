import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useAuth } from "@/contexts/AuthContext";
import {
  catalogErrorMessage,
  createAddonInSupabase,
  createProductInSupabase,
  deleteAddonInSupabase,
  deleteProductInSupabase,
  demoCreateAddon,
  demoCreateProduct,
  demoDeleteAddon,
  demoDeleteProduct,
  demoSetProductAddons,
  demoToggleAddon,
  demoToggleProduct,
  demoUpdateAddon,
  demoUpdateProduct,
  fetchCatalogFromSupabase,
  loadDemoCatalog,
  setProductAddonsInSupabase,
  toggleAddonInSupabase,
  toggleProductInSupabase,
  updateAddonInSupabase,
  updateProductInSupabase,
  uploadProductImage,
  type CatalogState,
} from "@/lib/catalog";
import type { AddonInput, ProductInput } from "@/types";
import type { RestaurantOperationsSettings } from "@/types";
import {
  DEFAULT_RESTAURANT_SETTINGS,
  fetchRestaurantSettings,
  persistRestaurantSettings,
  readDemoRestaurantSettings,
} from "@/lib/restaurantSettings";

interface CatalogContextValue extends CatalogState {
  mode: "supabase" | "demo";
  loading: boolean;
  error: string | null;
  restaurantSettings: RestaurantOperationsSettings;
  refresh: () => Promise<void>;
  saveRestaurantSettings: (settings: RestaurantOperationsSettings) => Promise<void>;
  createProduct: (input: ProductInput) => Promise<void>;
  updateProduct: (id: string, input: ProductInput) => Promise<void>;
  toggleProductActive: (id: string) => Promise<void>;
  deleteProduct: (id: string) => Promise<void>;
  createAddon: (input: AddonInput) => Promise<void>;
  updateAddon: (id: string, input: AddonInput) => Promise<void>;
  toggleAddonActive: (id: string) => Promise<void>;
  deleteAddon: (id: string) => Promise<void>;
  setProductAddons: (productId: string, addonIds: string[]) => Promise<void>;
  uploadImage: (file: File) => Promise<string>;
}

const emptyCatalog: CatalogState = {
  categories: [],
  products: [],
  addons: [],
};

const CatalogContext = createContext<CatalogContextValue | null>(null);

export function CatalogProvider({ children }: { children: ReactNode }) {
  const { mode, isAdmin, loading: authLoading } = useAuth();
  const [state, setState] = useState<CatalogState>(emptyCatalog);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [restaurantSettings, setRestaurantSettings] =
    useState<RestaurantOperationsSettings>(DEFAULT_RESTAURANT_SETTINGS);

  const refresh = useCallback(async () => {
    if (mode === "demo") {
      setState(loadDemoCatalog());
      setRestaurantSettings(readDemoRestaurantSettings());
      setError(null);
      setLoading(false);
      return;
    }

    try {
      const next = await fetchCatalogFromSupabase();
      setState(next);
      setError(null);
    } catch (loadError) {
      // Mantém o app utilizável com o catálogo demonstrativo se o banco ainda
      // não tiver sido configurado ou estiver indisponível.
      setState(loadDemoCatalog());
      setError(catalogErrorMessage(loadError));
    } finally {
      setLoading(false);
    }

    try {
      setRestaurantSettings(await fetchRestaurantSettings());
    } catch (settingsError) {
      setRestaurantSettings(DEFAULT_RESTAURANT_SETTINGS);
      setError((current) => current ?? catalogErrorMessage(settingsError));
    }
  }, [mode]);

  useEffect(() => {
    if (authLoading) return;
    void refresh();
  }, [authLoading, isAdmin, refresh]);

  const createProduct = useCallback(
    async (input: ProductInput) => {
      if (mode === "demo") demoCreateProduct(input);
      else await createProductInSupabase(input, state);
      await refresh();
    },
    [mode, state, refresh],
  );

  const updateProduct = useCallback(
    async (id: string, input: ProductInput) => {
      if (mode === "demo") demoUpdateProduct(id, input);
      else await updateProductInSupabase(id, input, state);
      await refresh();
    },
    [mode, state, refresh],
  );

  const toggleProductActive = useCallback(
    async (id: string) => {
      if (mode === "demo") demoToggleProduct(id);
      else await toggleProductInSupabase(id, state);
      await refresh();
    },
    [mode, state, refresh],
  );

  const deleteProduct = useCallback(
    async (id: string) => {
      if (mode === "demo") demoDeleteProduct(id);
      else await deleteProductInSupabase(id);
      await refresh();
    },
    [mode, refresh],
  );

  const createAddon = useCallback(
    async (input: AddonInput) => {
      if (mode === "demo") demoCreateAddon(input);
      else await createAddonInSupabase(input, state);
      await refresh();
    },
    [mode, state, refresh],
  );

  const updateAddon = useCallback(
    async (id: string, input: AddonInput) => {
      if (mode === "demo") demoUpdateAddon(id, input);
      else await updateAddonInSupabase(id, input);
      await refresh();
    },
    [mode, refresh],
  );

  const toggleAddonActive = useCallback(
    async (id: string) => {
      if (mode === "demo") demoToggleAddon(id);
      else await toggleAddonInSupabase(id, state);
      await refresh();
    },
    [mode, state, refresh],
  );

  const deleteAddon = useCallback(
    async (id: string) => {
      if (mode === "demo") demoDeleteAddon(id);
      else await deleteAddonInSupabase(id);
      await refresh();
    },
    [mode, refresh],
  );

  const setProductAddons = useCallback(
    async (productId: string, addonIds: string[]) => {
      if (mode === "demo") demoSetProductAddons(productId, addonIds);
      else await setProductAddonsInSupabase(productId, addonIds);
      await refresh();
    },
    [mode, refresh],
  );

  const uploadImage = useCallback((file: File) => uploadProductImage(file), []);
  const saveRestaurantSettings = useCallback(
    async (settings: RestaurantOperationsSettings) => {
      await persistRestaurantSettings(settings, mode);
      setRestaurantSettings(settings);
    },
    [mode],
  );

  const value = useMemo<CatalogContextValue>(
    () => ({
      ...state,
      mode,
      loading,
      error,
      restaurantSettings,
      refresh,
      saveRestaurantSettings,
      createProduct,
      updateProduct,
      toggleProductActive,
      deleteProduct,
      createAddon,
      updateAddon,
      toggleAddonActive,
      deleteAddon,
      setProductAddons,
      uploadImage,
    }),
    [
      state,
      mode,
      loading,
      error,
      restaurantSettings,
      refresh,
      saveRestaurantSettings,
      createProduct,
      updateProduct,
      toggleProductActive,
      deleteProduct,
      createAddon,
      updateAddon,
      toggleAddonActive,
      deleteAddon,
      setProductAddons,
      uploadImage,
    ],
  );

  return <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>;
}

export function useCatalog() {
  const context = useContext(CatalogContext);
  if (!context) throw new Error("useCatalog deve ser usado dentro de CatalogProvider.");
  return context;
}
