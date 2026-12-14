import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Banknote,
  CreditCard,
  MapPin,
  Minus,
  Plus,
  QrCode,
  ReceiptText,
  ShoppingBag,
  Trash2,
  Truck,
  UserRound,
} from "lucide-react";
import { useCart } from "@/contexts/CartContext";
import { useAuth } from "@/contexts/AuthContext";
import { useCatalog } from "@/contexts/CatalogContext";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { ProductImage } from "@/components/menu/ProductImage";
import { RESTAURANT } from "@/data/menu";
import { createOrder } from "@/lib/orders";
import { formatCurrency, maskCep, parsePrice } from "@/lib/utils";
import type { PaymentMethod } from "@/types";

const paymentOptions: Array<{
  id: PaymentMethod;
  label: string;
  description: string;
  icon: typeof QrCode;
}> = [
  { id: "pix", label: "Pix", description: "Pagamento rápido na entrega", icon: QrCode },
  {
    id: "cartao",
    label: "Cartão",
    description: "Crédito ou débito na maquininha",
    icon: CreditCard,
  },
  { id: "dinheiro", label: "Dinheiro", description: "Informe o troco ao entregador", icon: Banknote },
];

export function CheckoutPage() {
  const { user } = useAuth();
  const { restaurantSettings } = useCatalog();
  const { items, subtotal, count, setQuantity, removeItem, openCart, clear } = useCart();
  const navigate = useNavigate();
  const [payment, setPayment] = useState<PaymentMethod>("pix");
  const [troco, setTroco] = useState("");
  const [observacao, setObservacao] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const zone = useMemo(
    () =>
      user
        ? RESTAURANT.zonas.find(
            (item) => item.bairro.toLowerCase() === user.bairro.trim().toLowerCase(),
          )
        : undefined,
    [user],
  );

  if (!user) return null;

  if (items.length === 0) {
    return (
      <div className="mx-auto grid w-full max-w-3xl place-items-center px-4 py-20 sm:px-6">
        <div className="w-full rounded-3xl border border-carvao-200 bg-white p-10 text-center shadow-sm">
          <div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-carvao-100 text-3xl">
            🛒
          </div>
          <h1 className="mt-5 font-display text-2xl font-extrabold text-carvao-950">
            Seu carrinho está vazio
          </h1>
          <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-carvao-500">
            Volte ao cardápio, escolha seus espetinhos e monte um pedido digno de brasa.
          </p>
          <Button className="mt-6" onClick={() => navigate("/")}>
            <ShoppingBag className="h-4 w-4" />
            Ir para o cardápio
          </Button>
        </div>
      </div>
    );
  }

  const deliveryFee = zone?.taxa ?? restaurantSettings.taxaEntregaPadrao;
  const total = subtotal + deliveryFee;
  const belowMinimum = subtotal < restaurantSettings.pedidoMinimo;
  const addressComplete = Boolean(
    user.endereco && user.numero && user.bairro && user.cidade && user.cep,
  );
  const parsedTroco = troco.trim() ? parsePrice(troco) : null;

  const handleSubmit = async () => {
    setError(null);

    if (!addressComplete) {
      setError("Complete seu endereço na área do cliente antes de finalizar.");
      return;
    }
    if (items.length === 0) {
      setError("Seu carrinho está vazio.");
      return;
    }
    if (payment === "dinheiro" && troco.trim()) {
      if (parsedTroco === null || !Number.isFinite(parsedTroco) || parsedTroco < 0) {
        setError("Informe um valor de troco válido.");
        return;
      }
      if (parsedTroco > 0 && parsedTroco < total) {
        setError("O valor para troco precisa ser maior que o total do pedido.");
        return;
      }
    }

    setSubmitting(true);
    try {
      const result = await createOrder({
        user,
        items,
        payment,
        observacao,
        trocoPara:
          payment === "dinheiro" && parsedTroco !== null && Number.isFinite(parsedTroco)
            ? parsedTroco
            : null,
      });
      clear();
      navigate(`/pedido/${result.pedido_id}?novo=1`);
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "Não foi possível enviar o pedido. Tente novamente.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-carvao-500 transition hover:text-carvao-900"
      >
        <ArrowLeft className="h-4 w-4" />
        Voltar ao cardápio
      </Link>

      <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-brasa-600">
            Revisão do pedido
          </p>
          <h1 className="mt-1.5 font-display text-3xl font-extrabold tracking-tight text-carvao-950 sm:text-4xl">
            Finalizar pedido
          </h1>
          <p className="mt-1.5 text-sm text-carvao-500">
            Confira os itens, o endereço e a forma de pagamento.
          </p>
        </div>
        <div className="inline-flex items-center gap-2 rounded-xl border border-carvao-200 bg-white px-3.5 py-2 text-xs font-medium text-carvao-600">
          <UserRound className="h-4 w-4 text-brasa-500" />
          Pedido de <strong className="font-semibold text-carvao-950">{user.nome}</strong>
        </div>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
        <div className="space-y-6">
          <section className="rounded-2xl border border-carvao-200 bg-white">
            <div className="flex items-center justify-between gap-3 border-b border-carvao-100 px-5 py-4">
              <div className="flex items-center gap-2.5">
                <span className="grid h-8 w-8 place-items-center rounded-lg bg-carvao-100 text-carvao-700">
                  <ShoppingBag className="h-4 w-4" />
                </span>
                <div>
                  <h2 className="text-sm font-bold text-carvao-950">Seus itens</h2>
                  <p className="text-[11px] text-carvao-400">
                    {count} {count === 1 ? "item" : "itens"} no pedido
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={openCart}
                className="text-xs font-semibold text-brasa-700 underline-offset-2 hover:underline"
              >
                Editar no carrinho
              </button>
            </div>

            <ul className="divide-y divide-carvao-100 px-5">
              {items.map((item) => (
                <li key={item.id} className="flex items-center gap-3 py-4">
                  <ProductImage
                    product={item.product}
                    className="h-14 w-14 shrink-0 rounded-xl"
                    emojiClassName="text-xl"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-carvao-950">
                      {item.product.nome}
                    </p>
                    <p className="mt-0.5 text-xs text-carvao-500">
                      {formatCurrency(item.unitPrice)} cada
                    </p>
                    {item.addons.length > 0 ? (
                      <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-carvao-400">
                        {item.addons
                          .map(
                            (addon) =>
                              `${addon.quantidade > 1 ? `${addon.quantidade}x ` : ""}${addon.nome}`,
                          )
                          .join(" · ")}
                      </p>
                    ) : null}
                    {item.observacao ? (
                      <p className="mt-0.5 line-clamp-2 text-[11px] italic leading-snug text-carvao-400">
                        “{item.observacao}”
                      </p>
                    ) : null}
                  </div>
                  <div className="flex items-center rounded-lg border border-carvao-200">
                    <button
                      type="button"
                      onClick={() => setQuantity(item.id, item.quantity - 1)}
                      aria-label={`Diminuir ${item.product.nome}`}
                      className="grid h-8 w-8 place-items-center text-carvao-500 hover:text-carvao-950"
                    >
                      <Minus className="h-3 w-3" />
                    </button>
                    <span className="w-6 text-center text-xs font-bold tabular-nums">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => setQuantity(item.id, item.quantity + 1)}
                      aria-label={`Aumentar ${item.product.nome}`}
                      className="grid h-8 w-8 place-items-center text-carvao-500 hover:text-carvao-950"
                    >
                      <Plus className="h-3 w-3" />
                    </button>
                  </div>
                  <span className="w-20 text-right text-sm font-bold text-carvao-950">
                    {formatCurrency(item.unitPrice * item.quantity)}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeItem(item.id)}
                    aria-label={`Remover ${item.product.nome}`}
                    className="grid h-8 w-8 place-items-center rounded-lg text-carvao-300 hover:bg-vinho-50 hover:text-vinho-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </li>
              ))}
            </ul>
          </section>

          <section className="rounded-2xl border border-carvao-200 bg-white p-5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="grid h-8 w-8 place-items-center rounded-lg bg-carvao-100 text-carvao-700">
                  <MapPin className="h-4 w-4" />
                </span>
                <div>
                  <h2 className="text-sm font-bold text-carvao-950">Endereço de entrega</h2>
                  <p className="text-[11px] text-carvao-400">Endereço cadastrado na sua conta.</p>
                </div>
              </div>
              <Link
                to="/minha-conta"
                className="text-xs font-semibold text-brasa-700 underline-offset-2 hover:underline"
              >
                Ver conta
              </Link>
            </div>

            {addressComplete ? (
              <div className="mt-4 rounded-xl bg-creme p-4">
                <p className="text-sm font-semibold leading-relaxed text-carvao-900">
                  {user.endereco}, {user.numero}
                  {user.complemento ? ` — ${user.complemento}` : ""}
                </p>
                <p className="mt-1 text-xs text-carvao-500">
                  {user.bairro} · {user.cidade}/{user.estado} · CEP {maskCep(user.cep)}
                </p>
                <p className="mt-1 text-xs text-carvao-500">
                  Contato: {user.whatsapp || user.telefone}
                </p>
              </div>
            ) : (
              <div className="mt-4 rounded-xl border border-brasa-200 bg-brasa-50 p-4 text-xs text-brasa-800">
                Seu endereço está incompleto. Atualize seus dados na área do cliente antes
                de finalizar.
              </div>
            )}
          </section>

          <section className="rounded-2xl border border-carvao-200 bg-white p-5">
            <div className="flex items-center gap-2.5">
              <span className="grid h-8 w-8 place-items-center rounded-lg bg-carvao-100 text-carvao-700">
                <ReceiptText className="h-4 w-4" />
              </span>
              <div>
                <h2 className="text-sm font-bold text-carvao-950">Forma de pagamento</h2>
                <p className="text-[11px] text-carvao-400">Escolha como prefere pagar.</p>
              </div>
            </div>

            <div className="mt-4 grid gap-2.5 sm:grid-cols-3">
              {paymentOptions.map((option) => {
                const selected = payment === option.id;
                const Icon = option.icon;
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => setPayment(option.id)}
                    aria-pressed={selected}
                    className={`rounded-xl border p-3.5 text-left transition ${
                      selected
                        ? "border-brasa-500 bg-brasa-50 ring-4 ring-brasa-500/10"
                        : "border-carvao-200 bg-white hover:border-carvao-300"
                    }`}
                  >
                    <Icon
                      className={`h-5 w-5 ${selected ? "text-brasa-600" : "text-carvao-400"}`}
                    />
                    <p className="mt-2 text-sm font-semibold text-carvao-950">{option.label}</p>
                    <p className="mt-0.5 text-[11px] leading-snug text-carvao-500">
                      {option.description}
                    </p>
                  </button>
                );
              })}
            </div>

            {payment === "dinheiro" ? (
              <div className="mt-4 max-w-xs">
                <Input
                  label="Troco para quanto?"
                  value={troco}
                  onChange={(event) => setTroco(event.target.value)}
                  placeholder="Opcional. Ex.: 100,00"
                  inputMode="decimal"
                  hint="Deixe vazio se não precisar de troco."
                />
              </div>
            ) : null}
          </section>

          <section className="rounded-2xl border border-carvao-200 bg-white p-5">
            <Textarea
              label="Observações do pedido"
              value={observacao}
              onChange={(event) => setObservacao(event.target.value)}
              placeholder="Ex.: entregar na portaria, tocar o interfone, sem cebola..."
              rows={3}
              maxLength={240}
              hint="Essa observação vale para o pedido inteiro."
            />
          </section>
        </div>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-2xl border border-carvao-200 bg-white p-5 shadow-sm">
            <h2 className="font-display text-lg font-bold text-carvao-950">Resumo do pedido</h2>

            <dl className="mt-4 space-y-2.5 text-sm">
              <div className="flex items-center justify-between">
                <dt className="text-carvao-500">Subtotal ({count} itens)</dt>
                <dd className="font-medium text-carvao-900">{formatCurrency(subtotal)}</dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-carvao-500">Taxa de entrega</dt>
                <dd className="font-medium text-carvao-900">{formatCurrency(deliveryFee)}</dd>
              </div>
              <div className="flex items-center gap-1.5 text-xs text-carvao-400">
                <Truck className="h-3.5 w-3.5" />
                Entrega estimada em {zone?.tempoMin ?? restaurantSettings.tempoEntregaMin} a{" "}
                {zone?.tempoMax ?? restaurantSettings.tempoEntregaMax} min
              </div>
            </dl>

            <div className="mt-4 flex items-end justify-between border-t border-carvao-100 pt-4">
              <span className="text-sm font-semibold text-carvao-700">Total</span>
              <span className="font-display text-2xl font-extrabold text-carvao-950">
                {formatCurrency(total)}
              </span>
            </div>

            {belowMinimum ? (
              <div className="mt-4 rounded-xl border border-brasa-200 bg-brasa-50 px-3.5 py-3 text-xs font-medium text-brasa-800">
                O pedido mínimo é de {formatCurrency(restaurantSettings.pedidoMinimo)}. Adicione
                mais {formatCurrency(restaurantSettings.pedidoMinimo - subtotal)} para continuar.
              </div>
            ) : null}

            {error ? (
              <div className="mt-4 flex items-start gap-2 rounded-xl border border-vinho-200 bg-vinho-50 px-3.5 py-3 text-xs leading-relaxed text-vinho-700">
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                {error}
              </div>
            ) : null}

            <Button
              className="mt-4 w-full"
              size="lg"
              onClick={handleSubmit}
              loading={submitting}
              disabled={belowMinimum || !addressComplete}
            >
              Enviar pedido
              <ArrowRight className="h-4 w-4" />
            </Button>

            <Button
              variant="ghost"
              className="mt-1 w-full"
              onClick={() => navigate("/")}
            >
              Continuar escolhendo
            </Button>

            <p className="mt-3 text-center text-[10px] leading-relaxed text-carvao-400">
              Ao enviar, você concorda com o preparo imediato dos alimentos e com a política
              de entrega.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
