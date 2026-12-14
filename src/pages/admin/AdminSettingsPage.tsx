import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowUpRight,
  CheckCircle2,
  Cloud,
  Database,
  Clock3,
  KeyRound,
  LogOut,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  UserRound,
  UsersRound,
} from "lucide-react";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { useAuth } from "@/contexts/AuthContext";
import { useCatalog } from "@/contexts/CatalogContext";
import { formatCurrency, formatDate, maskCep, maskPhone, onlyDigits } from "@/lib/utils";
import { RESTAURANT } from "@/data/menu";
import {
  UF_LIST,
  validateCep,
  validateName,
  validatePhone,
  validateRequired,
  validateWhatsapp,
} from "@/lib/validators";
import type { AppUser, ProfileUpdateInput, RestaurantOperationsSettings } from "@/types";

type OperationsDraft = {
  pedidoMinimo: string;
  taxaEntregaPadrao: string;
  horario: string;
  tempoEntregaMin: string;
  tempoEntregaMax: string;
};

function toDraft(settings: RestaurantOperationsSettings): OperationsDraft {
  return {
    pedidoMinimo: String(settings.pedidoMinimo),
    taxaEntregaPadrao: String(settings.taxaEntregaPadrao),
    horario: settings.horario,
    tempoEntregaMin: String(settings.tempoEntregaMin),
    tempoEntregaMax: String(settings.tempoEntregaMax),
  };
}

type AdminProfileDraft = ProfileUpdateInput;

function profileDraft(user: AppUser): AdminProfileDraft {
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

export function AdminSettingsPage() {
  const { user, mode, signOut, updateProfile } = useAuth();
  const { restaurantSettings, saveRestaurantSettings } = useCatalog();
  const navigate = useNavigate();
  const [editingOperations, setEditingOperations] = useState(false);
  const [savingOperations, setSavingOperations] = useState(false);
  const [operationsError, setOperationsError] = useState<string | null>(null);
  const [operationsSaved, setOperationsSaved] = useState(false);
  const [operationsDraft, setOperationsDraft] = useState<OperationsDraft>(() =>
    toDraft(restaurantSettings),
  );
  const [editingProfile, setEditingProfile] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [profileSaved, setProfileSaved] = useState(false);
  const [profileForm, setProfileForm] = useState<AdminProfileDraft>(() => profileDraft(user!));

  useEffect(() => {
    if (!editingOperations) setOperationsDraft(toDraft(restaurantSettings));
  }, [restaurantSettings, editingOperations]);

  if (!user) return null;

  const handleLogout = async () => {
    await signOut();
    navigate("/login");
  };

  const setProfileField = (field: keyof AdminProfileDraft, value: string) => {
    setProfileForm((current) => ({ ...current, [field]: value }));
    setProfileError(null);
    setProfileSaved(false);
  };

  const handleSaveProfile = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = profileForm;
    const validation =
      validateName(form.nome) ??
      validatePhone(form.telefone) ??
      validateWhatsapp(form.whatsapp) ??
      validateCep(form.cep) ??
      validateRequired(form.endereco, "o endereço") ??
      validateRequired(form.numero, "o número") ??
      validateRequired(form.bairro, "o bairro") ??
      validateRequired(form.cidade, "a cidade") ??
      (!form.estado ? "Selecione o estado." : null);
    if (validation) {
      setProfileError(validation);
      return;
    }

    setSavingProfile(true);
    setProfileError(null);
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
      setEditingProfile(false);
      setProfileSaved(true);
    } catch (error) {
      setProfileError(
        error instanceof Error ? error.message : "Não foi possível salvar os dados.",
      );
    } finally {
      setSavingProfile(false);
    }
  };

  const resetDemo = () => {
    const confirmed = window.confirm(
      "Isso apagará as contas criadas em modo demo, o cardápio editado, os pedidos, as notificações simuladas, o carrinho e a sessão atual. Deseja continuar?",
    );
    if (!confirmed) return;
    localStorage.removeItem("brasa:demo:users:v1");
    localStorage.removeItem("brasa:demo:session:v1");
    localStorage.removeItem("brasa:cart:v1");
    localStorage.removeItem("brasa:cart:v2");
    localStorage.removeItem("brasa:catalog:v1");
    localStorage.removeItem("brasa:demo:orders:v1");
    localStorage.removeItem("brasa:demo:whatsapp:v1");
    localStorage.removeItem("brasa:demo:restaurant-settings:v1");
    window.location.href = "/login";
  };

  const handleSaveOperations = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setOperationsError(null);
    setOperationsSaved(false);

    const pedidoMinimo = Number(operationsDraft.pedidoMinimo);
    const taxaEntregaPadrao = Number(operationsDraft.taxaEntregaPadrao);
    const tempoEntregaMin = Number(operationsDraft.tempoEntregaMin);
    const tempoEntregaMax = Number(operationsDraft.tempoEntregaMax);
    if (
      !Number.isFinite(pedidoMinimo) ||
      pedidoMinimo < 0 ||
      !Number.isFinite(taxaEntregaPadrao) ||
      taxaEntregaPadrao < 0
    ) {
      setOperationsError("Informe valores válidos e não negativos para pedido mínimo e taxa.");
      return;
    }
    if (
      !Number.isInteger(tempoEntregaMin) ||
      !Number.isInteger(tempoEntregaMax) ||
      tempoEntregaMin < 1 ||
      tempoEntregaMax < tempoEntregaMin
    ) {
      setOperationsError("O prazo máximo deve ser maior ou igual ao mínimo e ambos em minutos.");
      return;
    }
    if (!operationsDraft.horario.trim()) {
      setOperationsError("Informe os dias e horários de funcionamento.");
      return;
    }

    setSavingOperations(true);
    try {
      await saveRestaurantSettings({
        pedidoMinimo,
        taxaEntregaPadrao,
        horario: operationsDraft.horario.trim(),
        tempoEntregaMin,
        tempoEntregaMax,
      });
      setEditingOperations(false);
      setOperationsSaved(true);
    } catch (error) {
      setOperationsError(
        error instanceof Error
          ? error.message
          : "Não foi possível salvar as configurações do restaurante.",
      );
    } finally {
      setSavingOperations(false);
    }
  };

  const address = [
    user.endereco,
    user.numero ? `nº ${user.numero}` : "",
    user.bairro,
    user.cidade,
    user.estado,
  ]
    .filter(Boolean)
    .join(", ");

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Sistema"
        title="Configurações"
        description="Dados da conta administrativa, conexão com o banco e regras de acesso."
      />

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-2xl border border-carvao-200 bg-white">
          <div className="flex flex-wrap items-center gap-2.5 border-b border-carvao-100 px-5 py-4">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-carvao-100 text-carvao-700">
              <UserRound className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-sm font-bold text-carvao-950">Conta do administrador</h2>
              <p className="text-[11px] text-carvao-400">Perfil autenticado no sistema</p>
            </div>
            <Badge variant="warning" className="ml-auto">Admin</Badge>
            {!editingProfile ? (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setProfileForm(profileDraft(user));
                  setProfileError(null);
                  setProfileSaved(false);
                  setEditingProfile(true);
                }}
              >
                Editar dados
              </Button>
            ) : null}
          </div>

          {editingProfile ? (
            <form onSubmit={(event) => void handleSaveProfile(event)} className="space-y-4 px-5 py-5" noValidate>
              <div className="grid gap-4 sm:grid-cols-2">
                <Input label="Nome completo" value={profileForm.nome} onChange={(e) => setProfileField("nome", e.target.value)} />
                <Input label="E-mail de acesso" value={user.email} disabled hint="O e-mail é usado para entrar e não pode ser alterado aqui." />
                <Input label="Telefone" value={maskPhone(profileForm.telefone)} onChange={(e) => setProfileField("telefone", onlyDigits(e.target.value).slice(0, 11))} />
                <Input label="WhatsApp" value={maskPhone(profileForm.whatsapp)} onChange={(e) => setProfileField("whatsapp", onlyDigits(e.target.value).slice(0, 11))} />
                <Input label="CEP" value={maskCep(profileForm.cep)} onChange={(e) => setProfileField("cep", onlyDigits(e.target.value).slice(0, 8))} />
                <Input label="Número" value={profileForm.numero} onChange={(e) => setProfileField("numero", e.target.value)} />
                <Input label="Rua ou avenida" value={profileForm.endereco} onChange={(e) => setProfileField("endereco", e.target.value)} containerClassName="sm:col-span-2" />
                <Input label="Complemento (opcional)" value={profileForm.complemento} onChange={(e) => setProfileField("complemento", e.target.value)} />
                <Input label="Bairro" value={profileForm.bairro} onChange={(e) => setProfileField("bairro", e.target.value)} />
                <Input label="Cidade" value={profileForm.cidade} onChange={(e) => setProfileField("cidade", e.target.value)} />
                <Select label="Estado" value={profileForm.estado} onChange={(e) => setProfileField("estado", e.target.value)}>
                  <option value="">Selecione</option>
                  {UF_LIST.map((uf) => <option key={uf} value={uf}>{uf}</option>)}
                </Select>
              </div>
              {profileError ? <p role="alert" className="rounded-lg bg-vinho-50 px-3 py-2 text-xs font-medium text-vinho-800">{profileError}</p> : null}
              <div className="flex justify-end gap-2">
                <Button type="button" variant="ghost" size="sm" disabled={savingProfile} onClick={() => { setEditingProfile(false); setProfileError(null); }}>Cancelar</Button>
                <Button type="submit" size="sm" loading={savingProfile}><CheckCircle2 className="h-4 w-4" />Salvar dados</Button>
              </div>
            </form>
          ) : <dl className="grid gap-4 px-5 py-5 sm:grid-cols-2">
            <div>
              <dt className="text-[10px] font-bold uppercase tracking-wide text-carvao-400">
                Nome
              </dt>
              <dd className="mt-1 text-sm font-medium text-carvao-900">{user.nome}</dd>
            </div>
            <div>
              <dt className="text-[10px] font-bold uppercase tracking-wide text-carvao-400">
                Desde
              </dt>
              <dd className="mt-1 text-sm font-medium text-carvao-900">
                {formatDate(user.criadoEm)}
              </dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-[10px] font-bold uppercase tracking-wide text-carvao-400">
                E-mail de acesso
              </dt>
              <dd className="mt-1 flex items-center gap-2 break-all text-sm font-medium text-carvao-900">
                <Mail className="h-4 w-4 shrink-0 text-carvao-300" />
                {user.email}
              </dd>
            </div>
            <div>
              <dt className="text-[10px] font-bold uppercase tracking-wide text-carvao-400">
                Telefone
              </dt>
              <dd className="mt-1 flex items-center gap-2 text-sm font-medium text-carvao-900">
                <Phone className="h-4 w-4 shrink-0 text-carvao-300" />
                {user.telefone ? maskPhone(user.telefone) : "—"}
              </dd>
            </div>
            <div>
              <dt className="text-[10px] font-bold uppercase tracking-wide text-carvao-400">
                WhatsApp
              </dt>
              <dd className="mt-1 flex items-center gap-2 text-sm font-medium text-carvao-900">
                <Phone className="h-4 w-4 shrink-0 text-success-500" />
                {user.whatsapp ? maskPhone(user.whatsapp) : "—"}
              </dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-[10px] font-bold uppercase tracking-wide text-carvao-400">
                Endereço do restaurante
              </dt>
              <dd className="mt-1 flex items-start gap-2 text-sm font-medium leading-relaxed text-carvao-900">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-carvao-300" />
                <span>
                  {address || RESTAURANT.endereco}
                  {user.cep ? ` · CEP ${maskCep(user.cep)}` : ""}
                </span>
              </dd>
            </div>
          </dl>}
          {profileSaved && !editingProfile ? (
            <p role="status" className="border-t border-carvao-100 px-5 py-3 text-xs font-semibold text-success-700">
              Dados do administrador atualizados com sucesso.
            </p>
          ) : null}

          <div className="border-t border-carvao-100 px-5 py-3">
            <Button variant="ghost" size="sm" className="text-vinho-600 hover:bg-vinho-50" onClick={handleLogout}>
              <LogOut className="h-4 w-4" />
              Encerrar sessão
            </Button>
          </div>
        </section>

        <div className="space-y-4">
          <section className="rounded-2xl border border-carvao-200 bg-white">
            <div className="flex items-center gap-2.5 border-b border-carvao-100 px-5 py-4">
              <span className="grid h-8 w-8 place-items-center rounded-lg bg-carvao-100 text-carvao-700">
                <Cloud className="h-4 w-4" />
              </span>
              <div>
                <h2 className="text-sm font-bold text-carvao-950">Conexão com o Supabase</h2>
                <p className="text-[11px] text-carvao-400">Autenticação e banco de dados</p>
              </div>
              <Badge
                variant={mode === "supabase" ? "success" : "warning"}
                className="ml-auto normal-case"
              >
                {mode === "supabase" ? "Conectado" : "Demonstração"}
              </Badge>
            </div>

            <div className="px-5 py-4">
              {mode === "supabase" ? (
                <div className="flex items-start gap-3 rounded-xl bg-success-50 p-3.5 text-success-800">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                  <p className="text-xs leading-relaxed">
                    Projeto conectado. Usuários, perfis e sessões estão sendo persistidos no
                    seu banco Supabase.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="flex items-start gap-2.5 rounded-xl bg-brasa-50 p-3.5 text-brasa-800">
                    <Sparkles className="mt-0.5 h-4 w-4 shrink-0" />
                    <p className="text-xs leading-relaxed">
                      O app está usando dados locais. Para conectar seu projeto real,
                      preencha as variáveis abaixo em um arquivo{" "}
                      <code className="rounded bg-white/70 px-1 py-0.5 font-mono text-[10px]">
                        .env.local
                      </code>{" "}
                      na raiz do projeto.
                    </p>
                  </div>
                  <div className="space-y-2">
                    <div className="rounded-lg bg-carvao-950 px-3 py-2 font-mono text-[11px] text-creme/80">
                      VITE_SUPABASE_URL=...
                    </div>
                    <div className="rounded-lg bg-carvao-950 px-3 py-2 font-mono text-[11px] text-creme/80">
                      VITE_SUPABASE_ANON_KEY=...
                    </div>
                  </div>
                  <p className="text-[11px] leading-relaxed text-carvao-400">
                    Depois de salvar, reinicie o servidor de desenvolvimento. O schema completo
                    (9 tabelas, RLS, triggers e funções) está em{" "}
                    <code className="rounded bg-carvao-100 px-1 py-0.5 font-mono text-[10px] text-carvao-700">
                      supabase/schema.sql
                    </code>{" "}
                    e o cardápio inicial em{" "}
                    <code className="rounded bg-carvao-100 px-1 py-0.5 font-mono text-[10px] text-carvao-700">
                      supabase/seed.sql
                    </code>
                    . O primeiro usuário promovido a admin terá acesso a este painel.
                  </p>
                </div>
              )}
            </div>
          </section>

          <section className="rounded-2xl border border-carvao-200 bg-white">
            <div className="flex items-center gap-2.5 border-b border-carvao-100 px-5 py-4">
              <span className="grid h-8 w-8 place-items-center rounded-lg bg-success-50 text-success-600">
                <MessageCircle className="h-4 w-4" />
              </span>
              <div>
                <h2 className="text-sm font-bold text-carvao-950">
                  Integração com WhatsApp
                </h2>
                <p className="text-[11px] text-carvao-400">
                  Notificações de status do pedido
                </p>
              </div>
              <Badge variant="warning" className="ml-auto normal-case">
                Simulada
              </Badge>
            </div>

            <div className="px-5 py-4">
              <p className="text-xs leading-relaxed text-carvao-500">
                As mudanças de status geram mensagens locais para o cliente, exibidas
                no simulador como se estivessem chegando no celular.
              </p>
              <ul className="mt-3 space-y-1.5 text-[11px] leading-relaxed text-carvao-500">
                <li>
                  <strong className="font-semibold text-carvao-700">
                    Em preparo
                  </strong>{" "}
                  → “Preparo iniciado”
                </li>
                <li>
                  <strong className="font-semibold text-carvao-700">
                    Saiu para entrega
                  </strong>{" "}
                  → aviso com previsão de chegada
                </li>
              </ul>
              <p className="mt-3 text-[10px] leading-relaxed text-carvao-400">
                Em produção, conecte a WhatsApp Cloud API por uma Edge Function. Nenhuma
                credencial é exposta no front-end.
              </p>
              <Link
                to="/admin/whatsapp"
                className="mt-3 inline-flex items-center gap-1.5 text-[11px] font-semibold text-success-700 underline-offset-2 hover:underline"
              >
                Abrir simulador
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </section>

          <section className="rounded-2xl border border-carvao-200 bg-white p-5">
            <div className="flex items-center gap-2.5">
              <span className="grid h-8 w-8 place-items-center rounded-lg bg-carvao-100 text-carvao-700">
                <UsersRound className="h-4 w-4" />
              </span>
              <h2 className="text-sm font-bold text-carvao-950">Perfis e permissões</h2>
            </div>

            <div className="mt-4 space-y-3">
              <div className="rounded-xl border border-carvao-200 p-3.5">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-brasa-600" />
                  <p className="text-xs font-bold text-carvao-950">Administrador</p>
                </div>
                <p className="mt-1.5 text-[11px] leading-relaxed text-carvao-500">
                  Acessa visão geral, pedidos, cardápio, relatórios e configurações. O perfil
                  é definido pelo campo <code className="font-mono">role</code> no banco.
                </p>
              </div>
              <div className="rounded-xl border border-carvao-200 p-3.5">
                <div className="flex items-center gap-2">
                  <KeyRound className="h-4 w-4 text-mel-700" />
                  <p className="text-xs font-bold text-carvao-950">Cliente</p>
                </div>
                <p className="mt-1.5 text-[11px] leading-relaxed text-carvao-500">
                  Acessa cardápio, carrinho, checkout, própria conta e acompanhamento dos
                  pedidos. Não acessa nenhuma rota <code className="font-mono">/admin</code>.
                </p>
              </div>
            </div>
          </section>
        </div>
      </div>

      <section className="rounded-2xl border border-carvao-200 bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-carvao-100 text-carvao-700">
            <Database className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-sm font-bold text-carvao-950">Operação do restaurante</h2>
              <p className="text-[11px] text-carvao-400">
                Dados usados no cardápio e no delivery
              </p>
            </div>
          </div>
          {!editingOperations ? (
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setOperationsDraft(toDraft(restaurantSettings));
                setOperationsError(null);
                setOperationsSaved(false);
                setEditingOperations(true);
              }}
            >
              Editar dados
            </Button>
          ) : null}
        </div>

        {editingOperations ? (
          <form onSubmit={(event) => void handleSaveOperations(event)} className="mt-5 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <Input
                id="settings-min-order"
                label="Pedido mínimo (R$)"
                type="number"
                min="0"
                step="0.01"
                value={operationsDraft.pedidoMinimo}
                onChange={(event) =>
                  setOperationsDraft((draft) => ({ ...draft, pedidoMinimo: event.target.value }))
                }
              />
              <Input
                id="settings-delivery-fee"
                label="Taxa padrão (R$)"
                type="number"
                min="0"
                step="0.01"
                value={operationsDraft.taxaEntregaPadrao}
                onChange={(event) =>
                  setOperationsDraft((draft) => ({
                    ...draft,
                    taxaEntregaPadrao: event.target.value,
                  }))
                }
              />
              <Input
                id="settings-hours"
                label="Dias e horário de funcionamento"
                icon={Clock3}
                placeholder="Ter a Dom · 18h às 23h30"
                value={operationsDraft.horario}
                onChange={(event) =>
                  setOperationsDraft((draft) => ({ ...draft, horario: event.target.value }))
                }
                containerClassName="xl:col-span-2"
              />
              <Input
                id="settings-delivery-min"
                label="Prazo mínimo (minutos)"
                type="number"
                min="1"
                step="1"
                value={operationsDraft.tempoEntregaMin}
                onChange={(event) =>
                  setOperationsDraft((draft) => ({
                    ...draft,
                    tempoEntregaMin: event.target.value,
                  }))
                }
              />
              <Input
                id="settings-delivery-max"
                label="Prazo máximo (minutos)"
                type="number"
                min="1"
                step="1"
                value={operationsDraft.tempoEntregaMax}
                onChange={(event) =>
                  setOperationsDraft((draft) => ({
                    ...draft,
                    tempoEntregaMax: event.target.value,
                  }))
                }
              />
            </div>
            {operationsError ? (
              <p role="alert" className="rounded-lg bg-vinho-50 px-3 py-2 text-xs font-medium text-vinho-800">
                {operationsError}
              </p>
            ) : null}
            <div className="flex flex-wrap items-center justify-end gap-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={savingOperations}
                onClick={() => {
                  setEditingOperations(false);
                  setOperationsError(null);
                }}
              >
                Cancelar
              </Button>
              <Button type="submit" size="sm" loading={savingOperations}>
                <CheckCircle2 className="h-4 w-4" />
                Salvar configurações
              </Button>
            </div>
          </form>
        ) : (
          <>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {[
                { label: "Pedido mínimo", value: formatCurrency(restaurantSettings.pedidoMinimo) },
                { label: "Taxa de entrega", value: formatCurrency(restaurantSettings.taxaEntregaPadrao) },
                { label: "Horário", value: restaurantSettings.horario },
                {
                  label: "Tempo de entrega",
                  value: `Entrega em até ${restaurantSettings.tempoEntregaMax} min`,
                },
              ].map((item) => (
                <div key={item.label} className="rounded-xl bg-creme/70 p-3.5">
                  <p className="text-[10px] font-bold uppercase tracking-wide text-carvao-400">
                    {item.label}
                  </p>
                  <p className="mt-1 text-sm font-semibold text-carvao-900">{item.value}</p>
                </div>
              ))}
            </div>
            <p className="mt-3 text-[11px] text-carvao-400">
              {operationsSaved ? (
                <span role="status" className="font-semibold text-success-700">
                  Configurações salvas. Os valores já estão atualizados no sistema.
                </span>
              ) : (
                <>
                  Esses valores são usados no cardápio, no checkout e no cálculo do delivery.
                  {mode === "demo" ? " No modo demonstração, ficam salvos neste navegador." : ""}
                </>
              )}
            </p>
          </>
        )}
      </section>

      {mode === "demo" ? (
        <section className="rounded-2xl border border-vinho-200 bg-vinho-50 p-5">
          <h2 className="text-sm font-bold text-vinho-900">Dados de demonstração</h2>
          <p className="mt-1 max-w-2xl text-xs leading-relaxed text-vinho-800/80">
            Remove as contas demo criadas neste navegador, o carrinho salvo e a sessão atual.
            Use para testar o cadastro do zero.
          </p>
          <Button variant="danger" size="sm" className="mt-3" onClick={resetDemo}>
            <RotateCcw className="h-4 w-4" />
            Resetar dados demo
          </Button>
        </section>
      ) : null}
    </div>
  );
}
