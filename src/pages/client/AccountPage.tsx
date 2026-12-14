import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  CalendarDays,
  ChevronRight,
  CircleAlert,
  Home,
  LayoutDashboard,
  LogOut,
  LockKeyhole,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  ReceiptText,
  Save,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  UserRound,
  X,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { fetchMyOrders } from "@/lib/orders";
import {
  ORDER_STATUS_LABEL,
  formatCurrency,
  formatDate,
  formatDateTime,
  initials,
  maskCep,
  maskPhone,
  orderStatusBadgeVariant,
  onlyDigits,
} from "@/lib/utils";
import {
  UF_LIST,
  validateCep,
  validateName,
  validatePhone,
  validateRequired,
  validateWhatsapp,
} from "@/lib/validators";
import { RESTAURANT } from "@/data/menu";
import type { AppUser, OrderView, ProfileUpdateInput } from "@/types";

type ProfileField = keyof ProfileUpdateInput;
type ProfileErrors = Partial<Record<ProfileField | "form", string>>;

function profileValues(user: AppUser): ProfileUpdateInput {
  return {
    nome: user.nome,
    telefone: user.telefone,
    whatsapp: user.whatsapp,
    cep: user.cep,
    endereco: user.endereco,
    numero: user.numero,
    complemento: user.complemento,
    bairro: user.bairro,
    cidade: user.cidade,
    estado: user.estado,
  };
}

export function AccountPage() {
  const { user, isAdmin, signOut, updateProfile, deleteAccount } = useAuth();
  const navigate = useNavigate();
  const [orders, setOrders] = useState<OrderView[]>([]);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [form, setForm] = useState<ProfileUpdateInput | null>(null);
  const [errors, setErrors] = useState<ProfileErrors>({});
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    let active = true;
    fetchMyOrders(user.id)
      .then((result) => {
        if (active) setOrders(result);
      })
      .catch(() => {
        // O histórico é complementar; a conta continua utilizável.
      });
    return () => {
      active = false;
    };
  }, [user]);

  if (!user) return null;

  const handleLogout = async () => {
    await signOut();
    navigate("/");
  };

  const beginEdit = () => {
    setForm(profileValues(user));
    setErrors({});
    setFeedback(null);
    setEditing(true);
  };

  const updateField = (field: ProfileField, value: string) => {
    setForm((current) => (current ? { ...current, [field]: value } : current));
    setErrors((current) => ({ ...current, [field]: undefined, form: undefined }));
  };

  const validateProfile = (values: ProfileUpdateInput): ProfileErrors => {
    const next: ProfileErrors = {};
    const nameError = validateName(values.nome);
    const phoneError = validatePhone(values.telefone);
    const whatsappError = validateWhatsapp(values.whatsapp);
    const cepError = validateCep(values.cep);
    if (nameError) next.nome = nameError;
    if (phoneError) next.telefone = phoneError;
    if (whatsappError) next.whatsapp = whatsappError;
    if (cepError) next.cep = cepError;
    for (const field of ["endereco", "numero", "bairro", "cidade"] as const) {
      const message = validateRequired(values[field], {
        endereco: "o endereço",
        numero: "o número",
        bairro: "o bairro",
        cidade: "a cidade",
      }[field]);
      if (message) next[field] = message;
    }
    if (!values.estado) next.estado = "Selecione o estado.";
    return next;
  };

  const handleSaveProfile = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!form) return;
    const nextErrors = validateProfile(form);
    setErrors(nextErrors);
    setFeedback(null);
    if (Object.keys(nextErrors).length > 0) return;

    setSaving(true);
    try {
      await updateProfile({
        ...form,
        nome: form.nome.trim(),
        endereco: form.endereco.trim(),
        numero: form.numero.trim(),
        complemento: form.complemento.trim(),
        bairro: form.bairro.trim(),
        cidade: form.cidade.trim(),
      });
      setEditing(false);
      setForm(null);
      setFeedback("Seus dados foram atualizados.");
    } catch (error) {
      setErrors({
        form:
          error instanceof Error
            ? error.message
            : "Não foi possível salvar seus dados. Tente novamente.",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteAccount = async () => {
    const confirmed = window.confirm(
      "Excluir sua conta permanentemente? Seus dados de cadastro, pedidos e histórico relacionado também serão removidos. Esta ação não pode ser desfeita.",
    );
    if (!confirmed) return;
    setDeleting(true);
    setFeedback(null);
    try {
      await deleteAccount();
      navigate("/", { replace: true });
    } catch (error) {
      setErrors({
        form:
          error instanceof Error
            ? error.message
            : "Não foi possível excluir a conta. Tente novamente.",
      });
      setDeleting(false);
    }
  };

  const fullAddress = [
    user.endereco,
    user.numero ? `nº ${user.numero}` : "",
    user.complemento,
    user.bairro,
    user.cidade,
    user.estado,
  ]
    .filter(Boolean)
    .join(", ");

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-brasa-600">
            Área do cliente
          </p>
          <h1 className="mt-1.5 font-display text-3xl font-extrabold tracking-tight text-carvao-950 sm:text-4xl">
            Minha conta
          </h1>
          <p className="mt-1.5 text-sm text-carvao-500">
            Seus dados, endereço de entrega e histórico de pedidos.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {isAdmin ? (
            <Button variant="outline" onClick={() => navigate("/admin")}>
              <LayoutDashboard className="h-4 w-4" />
              Painel admin
            </Button>
          ) : null}
          <Button variant="ghost" onClick={handleLogout}>
            <LogOut className="h-4 w-4" />
            Sair
          </Button>
        </div>
      </div>

      {feedback ? (
        <div role="status" className="mt-5 rounded-xl border border-success-200 bg-success-50 px-4 py-3 text-sm font-medium text-success-800">
          {feedback}
        </div>
      ) : null}
      {errors.form ? (
        <div role="alert" className="mt-5 flex items-start gap-2.5 rounded-xl border border-vinho-200 bg-vinho-50 px-4 py-3 text-sm text-vinho-800">
          <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{errors.form}</span>
        </div>
      ) : null}

      <div className="mt-8 overflow-hidden rounded-3xl bg-carvao-950 text-creme">
        <div className="relative px-6 py-7 sm:px-8 sm:py-8">
          <div
            className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-brasa-600/25 blur-3xl"
            aria-hidden
          />
          <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center">
            <span className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-mel-400 font-display text-xl font-extrabold text-brasa-900 shadow-lg ring-1 ring-inset ring-brasa-900/10">
              {initials(user.nome)}
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-2xl font-extrabold tracking-tight">
                  {user.nome}
                </h2>
                <Badge variant={isAdmin ? "warning" : "dark"} className="border border-white/10">
                  {isAdmin ? "Administrador" : "Cliente"}
                </Badge>
              </div>
              <p className="mt-1 truncate text-sm text-creme/55">{user.email}</p>
              <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-xs text-creme/60">
                <span className="inline-flex items-center gap-1.5">
                  <CalendarDays className="h-3.5 w-3.5" />
                  Cliente desde {formatDate(user.criadoEm)}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <MessageCircle className="h-3.5 w-3.5" />
                  WhatsApp {user.whatsapp ? maskPhone(user.whatsapp) : "não informado"}
                </span>
              </div>
            </div>
            <Link
              to="/"
              className="inline-flex h-10 shrink-0 items-center gap-2 rounded-xl bg-mel-400 px-4 text-sm font-semibold text-brasa-900 transition hover:bg-mel-300"
            >
              <ShoppingBag className="h-4 w-4" />
              Fazer um pedido
            </Link>
          </div>
        </div>
      </div>

      {!isAdmin ? (
        <div className="mt-5 flex flex-wrap items-center justify-end gap-2">
          {editing ? (
            <Button
              variant="outline"
              onClick={() => {
                setEditing(false);
                setForm(null);
                setErrors({});
              }}
              disabled={saving}
            >
              <X className="h-4 w-4" />
              Cancelar edição
            </Button>
          ) : (
            <Button variant="outline" onClick={beginEdit}>
              <UserRound className="h-4 w-4" />
              Editar meus dados
            </Button>
          )}
          <Button
            variant="danger"
            onClick={() => void handleDeleteAccount()}
            loading={deleting}
            disabled={saving}
          >
            <Trash2 className="h-4 w-4" />
            Excluir conta
          </Button>
        </div>
      ) : null}

      {editing && form ? (
        <form
          onSubmit={(event) => void handleSaveProfile(event)}
          className="mt-6 rounded-2xl border border-carvao-200 bg-white p-5 sm:p-6"
          noValidate
        >
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-carvao-100 pb-4">
            <div>
              <h2 className="text-sm font-bold text-carvao-950">Editar cadastro</h2>
              <p className="mt-1 text-xs text-carvao-500">
                Atualize seus contatos e endereço de entrega.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-carvao-50 px-3 py-2 text-xs text-carvao-600">
              <LockKeyhole className="h-3.5 w-3.5" />
              E-mail de acesso: {user.email}
            </span>
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <Input
              id="profile-nome"
              label="Nome completo"
              autoComplete="name"
              value={form.nome}
              onChange={(event) => updateField("nome", event.target.value)}
              error={errors.nome}
              containerClassName="sm:col-span-2"
            />
            <Input
              id="profile-telefone"
              label="Telefone"
              type="tel"
              inputMode="numeric"
              autoComplete="tel"
              value={maskPhone(form.telefone)}
              onChange={(event) =>
                updateField("telefone", onlyDigits(event.target.value).slice(0, 11))
              }
              error={errors.telefone}
            />
            <Input
              id="profile-whatsapp"
              label="WhatsApp"
              type="tel"
              inputMode="numeric"
              value={maskPhone(form.whatsapp)}
              onChange={(event) =>
                updateField("whatsapp", onlyDigits(event.target.value).slice(0, 11))
              }
              error={errors.whatsapp}
            />
            <Input
              id="profile-cep"
              label="CEP"
              inputMode="numeric"
              autoComplete="postal-code"
              value={maskCep(form.cep)}
              onChange={(event) =>
                updateField("cep", onlyDigits(event.target.value).slice(0, 8))
              }
              error={errors.cep}
            />
            <Input
              id="profile-numero"
              label="Número"
              autoComplete="address-line2"
              value={form.numero}
              onChange={(event) => updateField("numero", event.target.value)}
              error={errors.numero}
            />
            <Input
              id="profile-endereco"
              label="Rua ou avenida"
              autoComplete="address-line1"
              value={form.endereco}
              onChange={(event) => updateField("endereco", event.target.value)}
              error={errors.endereco}
              containerClassName="sm:col-span-2"
            />
            <Input
              id="profile-complemento"
              label="Complemento (opcional)"
              autoComplete="address-line3"
              value={form.complemento}
              onChange={(event) => updateField("complemento", event.target.value)}
            />
            <Input
              id="profile-bairro"
              label="Bairro"
              autoComplete="address-level3"
              value={form.bairro}
              onChange={(event) => updateField("bairro", event.target.value)}
              error={errors.bairro}
            />
            <Input
              id="profile-cidade"
              label="Cidade"
              autoComplete="address-level2"
              value={form.cidade}
              onChange={(event) => updateField("cidade", event.target.value)}
              error={errors.cidade}
            />
            <Select
              id="profile-estado"
              label="Estado"
              autoComplete="address-level1"
              value={form.estado}
              onChange={(event) => updateField("estado", event.target.value)}
              error={errors.estado}
            >
              <option value="">Selecione</option>
              {UF_LIST.map((uf) => (
                <option key={uf} value={uf}>
                  {uf}
                </option>
              ))}
            </Select>
          </div>
          <div className="mt-5 flex justify-end">
            <Button type="submit" loading={saving}>
              <Save className="h-4 w-4" />
              Salvar alterações
            </Button>
          </div>
        </form>
      ) : null}

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.05fr_0.95fr]">
        <div className={`space-y-6 ${editing ? "hidden" : ""}`}>
          <section className="rounded-2xl border border-carvao-200 bg-white p-5 sm:p-6">
            <div className="flex items-center gap-2.5 border-b border-carvao-100 pb-4">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-carvao-100 text-carvao-700">
                <UserRound className="h-4 w-4" />
              </span>
              <div>
                <h2 className="text-sm font-bold text-carvao-950">Dados pessoais</h2>
                <p className="text-[11px] text-carvao-400">Informações do seu cadastro.</p>
              </div>
            </div>

            <dl className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <dt className="text-[11px] font-semibold uppercase tracking-wide text-carvao-400">
                  Nome completo
                </dt>
                <dd className="mt-1 flex items-start gap-2 text-sm font-medium text-carvao-900">
                  <UserRound className="mt-0.5 h-4 w-4 shrink-0 text-carvao-300" />
                  {user.nome}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] font-semibold uppercase tracking-wide text-carvao-400">
                  E-mail
                </dt>
                <dd className="mt-1 flex items-start gap-2 break-all text-sm font-medium text-carvao-900">
                  <Mail className="mt-0.5 h-4 w-4 shrink-0 text-carvao-300" />
                  {user.email}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] font-semibold uppercase tracking-wide text-carvao-400">
                  Telefone
                </dt>
                <dd className="mt-1 flex items-start gap-2 text-sm font-medium text-carvao-900">
                  <Phone className="mt-0.5 h-4 w-4 shrink-0 text-carvao-300" />
                  {user.telefone ? maskPhone(user.telefone) : "Não informado"}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] font-semibold uppercase tracking-wide text-carvao-400">
                  WhatsApp
                </dt>
                <dd className="mt-1 flex items-start gap-2 text-sm font-medium text-carvao-900">
                  <MessageCircle className="mt-0.5 h-4 w-4 shrink-0 text-success-500" />
                  {user.whatsapp ? maskPhone(user.whatsapp) : "Não informado"}
                </dd>
              </div>
            </dl>
          </section>

          <section className="rounded-2xl border border-carvao-200 bg-white p-5 sm:p-6">
            <div className="flex items-center gap-2.5 border-b border-carvao-100 pb-4">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-carvao-100 text-carvao-700">
                <Home className="h-4 w-4" />
              </span>
              <div>
                <h2 className="text-sm font-bold text-carvao-950">Endereço de entrega</h2>
                <p className="text-[11px] text-carvao-400">Para onde levamos a brasa.</p>
              </div>
            </div>

            {fullAddress ? (
              <div className="mt-4 flex items-start gap-3 rounded-xl bg-creme p-4">
                <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-brasa-600" />
                <div>
                  <p className="text-sm font-semibold leading-relaxed text-carvao-900">
                    {fullAddress}
                  </p>
                  <p className="mt-1 text-xs text-carvao-500">
                    CEP {maskCep(user.cep) || "—"}
                  </p>
                </div>
              </div>
            ) : (
              <p className="mt-4 text-sm text-carvao-500">
                Nenhum endereço cadastrado ainda.
              </p>
            )}
          </section>
        </div>

        <div className="space-y-6">
          <section className="rounded-2xl border border-carvao-200 bg-white p-5 sm:p-6">
            <div className="flex items-center gap-2.5 border-b border-carvao-100 pb-4">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-carvao-100 text-carvao-700">
                <ReceiptText className="h-4 w-4" />
              </span>
              <div>
                <h2 className="text-sm font-bold text-carvao-950">Meus pedidos</h2>
                <p className="text-[11px] text-carvao-400">Acompanhe seus pedidos e status.</p>
              </div>
            </div>

            {orders.length > 0 ? (
              <ul className="mt-4 divide-y divide-carvao-100">
                {orders.slice(0, 4).map((order) => (
                  <li key={order.id}>
                    <Link
                      to={`/pedido/${order.id}`}
                      className="group flex items-center gap-3 py-3.5 transition hover:bg-creme/60"
                    >
                      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brasa-50 text-brasa-700">
                        <ReceiptText className="h-4 w-4" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-2">
                          <span className="text-sm font-semibold text-carvao-950">
                            Pedido #{order.numero}
                          </span>
                          <Badge
                            variant={orderStatusBadgeVariant(order.status)}
                            className="normal-case"
                          >
                            {ORDER_STATUS_LABEL[order.status]}
                          </Badge>
                        </span>
                        <span className="mt-0.5 block text-[11px] text-carvao-400">
                          {formatDateTime(order.criadoEm)} · {formatCurrency(order.total)}
                        </span>
                      </span>
                      <ChevronRight className="h-4 w-4 shrink-0 text-carvao-300 transition group-hover:text-brasa-600" />
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="mt-5 rounded-xl border border-dashed border-carvao-300 bg-creme px-5 py-8 text-center">
                <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-white text-2xl shadow-sm">
                  🍢
                </div>
                <p className="mt-3 text-sm font-semibold text-carvao-900">
                  Nenhum pedido por aqui ainda
                </p>
                <p className="mx-auto mt-1 max-w-xs text-xs leading-relaxed text-carvao-500">
                  Quando você fizer seu primeiro pedido, ele aparecerá aqui com o status em
                  tempo real.
                </p>
                <Button
                  variant="outline"
                  size="sm"
                  className="mt-4"
                  onClick={() => navigate("/")}
                >
                  Ver cardápio
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </div>
            )}
          </section>

          <section className="rounded-2xl border border-carvao-200 bg-white p-5 sm:p-6">
            <h2 className="text-sm font-bold text-carvao-950">Precisa de ajuda?</h2>
            <p className="mt-1 text-xs leading-relaxed text-carvao-500">
              Fale com a nossa equipe pelo WhatsApp ou pelos dados abaixo.
            </p>
            <div className="mt-4 space-y-3 text-sm">
              <a
                href={`https://wa.me/${RESTAURANT.whatsapp}`}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-2.5 rounded-xl bg-success-50 px-3.5 py-3 font-medium text-success-800 transition hover:bg-success-100"
              >
                <MessageCircle className="h-4 w-4" />
                WhatsApp do restaurante
              </a>
              <p className="flex items-center gap-2.5 px-1 text-xs text-carvao-500">
                <MapPin className="h-4 w-4 text-carvao-300" />
                {RESTAURANT.endereco}
              </p>
              <p className="flex items-center gap-2.5 px-1 text-xs text-carvao-500">
                <ShieldCheck className="h-4 w-4 text-carvao-300" />
                Seus dados são usados apenas para pedidos e entregas.
              </p>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
