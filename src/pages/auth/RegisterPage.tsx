import { useState, type FormEvent } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowRight,
  Eye,
  EyeOff,
  Home,
  KeyRound,
  LockKeyhole,
  Mail,
  MailCheck,
  MapPin,
  ShieldCheck,
  Sparkles,
  UserRound,
  UserRoundPlus,
} from "lucide-react";
import { AuthLayout } from "@/components/layout/AuthLayout";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Button } from "@/components/ui/Button";
import { FullPageLoader } from "@/components/ui/FullPageLoader";
import { useAuth } from "@/contexts/AuthContext";
import {
  UF_LIST,
  validateCep,
  validateEmail,
  validateName,
  validatePassword,
  validatePasswordConfirm,
  validatePhone,
  validateRequired,
  validateWhatsapp,
} from "@/lib/validators";
import { maskCep, maskPhone, onlyDigits } from "@/lib/utils";
import type { RegisterInput } from "@/types";

interface RegisterFormState {
  nome: string;
  email: string;
  telefone: string;
  whatsapp: string;
  cep: string;
  endereco: string;
  numero: string;
  complemento: string;
  bairro: string;
  cidade: string;
  estado: string;
  password: string;
  confirmPassword: string;
}

type FormField = keyof RegisterFormState;
type FormErrors = Partial<Record<FormField | "form", string>>;

const initialState: RegisterFormState = {
  nome: "",
  email: "",
  telefone: "",
  whatsapp: "",
  cep: "",
  endereco: "",
  numero: "",
  complemento: "",
  bairro: "",
  cidade: "",
  estado: "SP",
  password: "",
  confirmPassword: "",
};

function validateForm(form: RegisterFormState): FormErrors {
  const errors: FormErrors = {};

  const nome = validateName(form.nome);
  if (nome) errors.nome = nome;

  const email = validateEmail(form.email);
  if (email) errors.email = email;

  const telefone = validatePhone(form.telefone);
  if (telefone) errors.telefone = telefone;

  const whatsapp = validateWhatsapp(form.whatsapp);
  if (whatsapp) errors.whatsapp = whatsapp;

  const cep = validateCep(form.cep);
  if (cep) errors.cep = cep;

  const endereco = validateRequired(form.endereco, "o endereço (rua/avenida)");
  if (endereco) errors.endereco = endereco;

  const numero = validateRequired(form.numero, "o número");
  if (numero) errors.numero = numero;

  const bairro = validateRequired(form.bairro, "o bairro");
  if (bairro) errors.bairro = bairro;

  const cidade = validateRequired(form.cidade, "a cidade");
  if (cidade) errors.cidade = cidade;

  if (!form.estado) errors.estado = "Selecione o estado.";

  const password = validatePassword(form.password);
  if (password) errors.password = password;

  const confirm = validatePasswordConfirm(form.password, form.confirmPassword);
  if (confirm) errors.confirmPassword = confirm;

  return errors;
}

export function RegisterPage() {
  const { user, loading, signUp, mode } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [form, setForm] = useState<RegisterFormState>(initialState);
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const rawRedirect = searchParams.get("redirect");
  const redirect =
    rawRedirect && rawRedirect.startsWith("/") && !rawRedirect.startsWith("//")
      ? rawRedirect
      : null;

  if (loading) return <FullPageLoader label="Verificando sessão..." />;

  if (user && !sent) {
    return <Navigate to={user.role === "admin" ? "/admin" : (redirect ?? "/minha-conta")} replace />;
  }

  const update = (field: FormField, value: string) => {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => {
      if (!current[field] && !current.form) return current;
      const next = { ...current };
      delete next[field];
      delete next.form;
      return next;
    });
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors = validateForm(form);
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      const firstField = Object.keys(nextErrors)[0];
      document.getElementById(firstField)?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }

    const payload: RegisterInput = {
      nome: form.nome.trim(),
      email: form.email.trim().toLowerCase(),
      telefone: onlyDigits(form.telefone),
      whatsapp: onlyDigits(form.whatsapp),
      cep: onlyDigits(form.cep),
      endereco: form.endereco.trim(),
      numero: form.numero.trim(),
      complemento: form.complemento.trim(),
      bairro: form.bairro.trim(),
      cidade: form.cidade.trim(),
      estado: form.estado,
      password: form.password,
    };

    setSubmitting(true);
    setErrors({});
    try {
      const result = await signUp(payload);
      if (result.needsConfirmation) {
        setSent(true);
      } else {
        navigate(redirect ?? "/minha-conta", { replace: true });
      }
    } catch (error) {
      setErrors({
        form: error instanceof Error ? error.message : "Não foi possível criar sua conta.",
      });
      window.scrollTo({ top: 0, behavior: "smooth" });
    } finally {
      setSubmitting(false);
    }
  };

  if (sent) {
    return (
      <AuthLayout
        title="Confirme seu e-mail."
        subtitle="Falta só um passo para a brasa acender."
        alternate={
          <p className="text-center text-sm text-carvao-500">
            Já confirmou?{" "}
            <Link
              to="/login"
              className="font-semibold text-brasa-700 underline-offset-2 hover:underline"
            >
              Entrar na conta
            </Link>
          </p>
        }
      >
        <div className="rounded-2xl border border-carvao-200 bg-white p-6 text-center">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-success-100 text-success-700">
            <MailCheck className="h-7 w-7" />
          </div>
          <h2 className="mt-4 font-display text-xl font-bold text-carvao-950">
            Link enviado para {form.email}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-carvao-500">
            Abra o e-mail e clique no link de confirmação para ativar sua conta. Depois é
            só voltar aqui e fazer login.
          </p>
          <Button className="mt-5 w-full" onClick={() => navigate("/login")}>
            Ir para o login
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      wide
      title="Crie sua conta."
      subtitle="É rapidinho: seus dados, seu endereço e você já pode pedir."
      alternate={
        <p className="text-center text-sm text-carvao-500">
          Já tem conta?{" "}
          <Link
            to={redirect ? `/login?redirect=${encodeURIComponent(redirect)}` : "/login"}
            className="font-semibold text-brasa-700 underline-offset-2 hover:underline"
          >
            Entrar
          </Link>
        </p>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-8" noValidate>
        {errors.form ? (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-vinho-200 bg-vinho-50 px-3.5 py-3 text-sm text-vinho-700"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{errors.form}</span>
          </div>
        ) : null}

        <section>
          <div className="flex items-center gap-2.5">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-brasa-100 text-brasa-700">
              <UserRound className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-sm font-bold text-carvao-950">Seus dados</h2>
              <p className="text-[11px] text-carvao-400">Como podemos te chamar e falar com você.</p>
            </div>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Input
              id="nome"
              label="Nome completo"
              placeholder="Ex.: Ana Souza"
              autoComplete="name"
              icon={UserRound}
              value={form.nome}
              onChange={(event) => update("nome", event.target.value)}
              error={errors.nome}
              hint="Somente letras e acentos, mínimo 2 caracteres."
              containerClassName="sm:col-span-2"
            />
            <Input
              id="email"
              label="E-mail"
              type="email"
              placeholder="voce@email.com"
              autoComplete="email"
              icon={Mail}
              value={form.email}
              onChange={(event) => update("email", event.target.value)}
              error={errors.email}
              containerClassName="sm:col-span-2"
            />
            <Input
              id="telefone"
              label="Telefone (com DDD)"
              type="tel"
              inputMode="numeric"
              placeholder="(11) 99999-9999"
              autoComplete="tel"
              value={maskPhone(form.telefone)}
              onChange={(event) => update("telefone", onlyDigits(event.target.value).slice(0, 11))}
              error={errors.telefone}
            />
            <Input
              id="whatsapp"
              label="WhatsApp (somente números)"
              type="tel"
              inputMode="numeric"
              placeholder="(11) 99999-9999"
              value={maskPhone(form.whatsapp)}
              onChange={(event) => update("whatsapp", onlyDigits(event.target.value).slice(0, 11))}
              error={errors.whatsapp}
              hint="Usaremos para avisar sobre seu pedido."
            />
          </div>
        </section>

        <div className="h-px bg-carvao-200" />

        <section>
          <div className="flex items-center gap-2.5">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-brasa-100 text-brasa-700">
              <MapPin className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-sm font-bold text-carvao-950">Endereço de entrega</h2>
              <p className="text-[11px] text-carvao-400">
                Complete o endereço para agilizar seus pedidos.
              </p>
            </div>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Input
              id="cep"
              label="CEP"
              inputMode="numeric"
              placeholder="00000-000"
              autoComplete="postal-code"
              value={maskCep(form.cep)}
              onChange={(event) => update("cep", onlyDigits(event.target.value).slice(0, 8))}
              error={errors.cep}
              hint="8 dígitos."
            />
            <Input
              id="numero"
              label="Número"
              placeholder="Ex.: 250"
              autoComplete="address-line2"
              value={form.numero}
              onChange={(event) => update("numero", event.target.value)}
              error={errors.numero}
            />
            <Input
              id="endereco"
              label="Endereço (rua/avenida)"
              placeholder="Ex.: Rua das Brasas"
              autoComplete="address-line1"
              icon={Home}
              value={form.endereco}
              onChange={(event) => update("endereco", event.target.value)}
              error={errors.endereco}
              containerClassName="sm:col-span-2"
            />
            <Input
              id="complemento"
              label="Complemento (opcional)"
              placeholder="Apto, bloco, referência..."
              autoComplete="address-line3"
              value={form.complemento}
              onChange={(event) => update("complemento", event.target.value)}
              hint="Opcional."
            />
            <Input
              id="bairro"
              label="Bairro"
              placeholder="Ex.: Bela Vista"
              autoComplete="address-level3"
              value={form.bairro}
              onChange={(event) => update("bairro", event.target.value)}
              error={errors.bairro}
            />
            <Input
              id="cidade"
              label="Cidade"
              placeholder="Ex.: São Paulo"
              autoComplete="address-level2"
              value={form.cidade}
              onChange={(event) => update("cidade", event.target.value)}
              error={errors.cidade}
            />
            <Select
              id="estado"
              label="Estado"
              autoComplete="address-level1"
              value={form.estado}
              onChange={(event) => update("estado", event.target.value)}
              error={errors.estado}
            >
              {UF_LIST.map((uf) => (
                <option key={uf} value={uf}>
                  {uf}
                </option>
              ))}
            </Select>
          </div>
        </section>

        <div className="h-px bg-carvao-200" />

        <section>
          <div className="flex items-center gap-2.5">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-brasa-100 text-brasa-700">
              <LockKeyhole className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-sm font-bold text-carvao-950">Acesso</h2>
              <p className="text-[11px] text-carvao-400">Crie uma senha segura para sua conta.</p>
            </div>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Input
              id="password"
              label="Senha"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              placeholder="Mínimo 6 caracteres"
              icon={KeyRound}
              value={form.password}
              onChange={(event) => update("password", event.target.value)}
              error={errors.password}
              rightSlot={
                <button
                  type="button"
                  onClick={() => setShowPassword((visible) => !visible)}
                  aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
                  className="grid h-9 w-9 place-items-center rounded-lg text-carvao-400 transition hover:bg-carvao-100 hover:text-carvao-700"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              }
            />
            <Input
              id="confirmPassword"
              label="Confirmar senha"
              type={showConfirm ? "text" : "password"}
              autoComplete="new-password"
              placeholder="Repita a senha"
              icon={KeyRound}
              value={form.confirmPassword}
              onChange={(event) => update("confirmPassword", event.target.value)}
              error={errors.confirmPassword}
              rightSlot={
                <button
                  type="button"
                  onClick={() => setShowConfirm((visible) => !visible)}
                  aria-label={showConfirm ? "Ocultar confirmação" : "Mostrar confirmação"}
                  className="grid h-9 w-9 place-items-center rounded-lg text-carvao-400 transition hover:bg-carvao-100 hover:text-carvao-700"
                >
                  {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              }
            />
          </div>
        </section>

        <div>
          <Button type="submit" size="lg" className="w-full" loading={submitting}>
            {!submitting ? <UserRoundPlus className="h-4 w-4" /> : null}
            Criar minha conta
          </Button>
          <p className="mt-3 text-center text-[11px] leading-relaxed text-carvao-400">
            Ao criar a conta, você concorda com o uso dos seus dados para processar pedidos
            e entregas.
          </p>
        </div>
      </form>

      {mode === "demo" ? (
        <div className="mt-6 flex items-start gap-2 rounded-xl border border-brasa-200 bg-brasa-50 px-3.5 py-3 text-[11px] leading-relaxed text-brasa-800">
          <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <p>
            <strong>Modo demonstração:</strong> sua conta será salva apenas neste navegador.
            Configure o Supabase para persistir os dados no banco.
          </p>
        </div>
      ) : (
        <div className="mt-6 flex items-start gap-2 text-[11px] leading-relaxed text-carvao-400">
          <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <p>
            Seus dados são protegidos. O endereço é usado apenas para entregas e o WhatsApp
            para avisos do pedido.
          </p>
        </div>
      )}
    </AuthLayout>
  );
}
