import { RESTAURANT } from "@/data/menu";
import { supabase } from "@/lib/supabase";
import type { RestaurantOperationsSettings } from "@/types";

export const DEMO_RESTAURANT_SETTINGS_KEY = "brasa:demo:restaurant-settings:v1";

export const DEFAULT_RESTAURANT_SETTINGS: RestaurantOperationsSettings = {
  pedidoMinimo: RESTAURANT.pedidoMinimo,
  taxaEntregaPadrao: RESTAURANT.taxaEntrega,
  horario: RESTAURANT.horario,
  tempoEntregaMin: RESTAURANT.tempoEntregaMin,
  tempoEntregaMax: RESTAURANT.tempoEntregaMax,
};

function isSettings(value: unknown): value is RestaurantOperationsSettings {
  if (!value || typeof value !== "object") return false;
  const row = value as Partial<RestaurantOperationsSettings>;
  return (
    Number.isFinite(row.pedidoMinimo) &&
    Number.isFinite(row.taxaEntregaPadrao) &&
    typeof row.horario === "string" &&
    Number.isFinite(row.tempoEntregaMin) &&
    Number.isFinite(row.tempoEntregaMax)
  );
}

export function readDemoRestaurantSettings(): RestaurantOperationsSettings {
  try {
    const raw = localStorage.getItem(DEMO_RESTAURANT_SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_RESTAURANT_SETTINGS };
    const parsed: unknown = JSON.parse(raw);
    return isSettings(parsed)
      ? { ...DEFAULT_RESTAURANT_SETTINGS, ...parsed }
      : { ...DEFAULT_RESTAURANT_SETTINGS };
  } catch {
    return { ...DEFAULT_RESTAURANT_SETTINGS };
  }
}

export async function fetchRestaurantSettings(): Promise<RestaurantOperationsSettings> {
  if (!supabase) return readDemoRestaurantSettings();

  const { data, error } = await supabase
    .from("delivery_settings")
    .select("pedido_minimo,taxa_entrega_padrao,tempo_entrega_min,tempo_entrega_max,horarios")
    .eq("id", 1)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) return { ...DEFAULT_RESTAURANT_SETTINGS };

  const hours = data.horarios as Record<string, unknown> | null;
  return {
    pedidoMinimo: Number(data.pedido_minimo),
    taxaEntregaPadrao: Number(data.taxa_entrega_padrao),
    horario:
      typeof hours?.resumo === "string" && hours.resumo.trim()
        ? hours.resumo
        : RESTAURANT.horario,
    tempoEntregaMin: Number(data.tempo_entrega_min),
    tempoEntregaMax: Number(data.tempo_entrega_max),
  };
}

export async function persistRestaurantSettings(
  settings: RestaurantOperationsSettings,
  mode: "demo" | "supabase",
): Promise<void> {
  if (mode === "demo" || !supabase) {
    try {
      localStorage.setItem(DEMO_RESTAURANT_SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      throw new Error("Não foi possível salvar as configurações neste navegador.");
    }
    return;
  }

  const { data: current, error: readError } = await supabase
    .from("delivery_settings")
    .select("horarios")
    .eq("id", 1)
    .maybeSingle();
  if (readError) throw new Error(readError.message);

  const previousHours =
    current?.horarios && typeof current.horarios === "object" && !Array.isArray(current.horarios)
      ? (current.horarios as Record<string, unknown>)
      : {};
  const { error } = await supabase
    .from("delivery_settings")
    .update({
      pedido_minimo: settings.pedidoMinimo,
      taxa_entrega_padrao: settings.taxaEntregaPadrao,
      tempo_entrega_min: settings.tempoEntregaMin,
      tempo_entrega_max: settings.tempoEntregaMax,
      horarios: { ...previousHours, resumo: settings.horario },
    })
    .eq("id", 1);
  if (error) throw new Error(error.message);
}
