import { useState, type FormEvent } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { AlertCircle, Eye, EyeOff, KeyRound, LogIn, Mail, ShieldCheck, Sparkles } from "lucide-react";
import { AuthLayout } from "@/components/layout/AuthLayout";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { FullPageLoader } from "@/components/ui/FullPageLoader";
import { useAuth } from "@/contexts/AuthContext";
import { validateEmail } from "@/lib/validators";

export function LoginPage() {
  const { user, loading, signIn, mode } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string; form?: string }>({});
  const [submitting, setSubmitting] = useState(false);

  const rawRedirect = searchParams.get("redirect");
  const redirect =
    rawRedirect && rawRedirect.startsWith("/") && !rawRedirect.startsWith("//")
      ? rawRedirect
      : null;

  if (loading) return <FullPageLoader label="Verificando sessão..." />;

  if (user) {
    const destination = redirect ?? (user.role === "admin" ? "/admin" : "/");
    return <Navigate to={destination} replace />;
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const emailError = validateEmail(email);
    const passwordError = password ? null : "Informe sua senha.";
    if (emailError || passwordError) {
      setErrors({ email: emailError ?? undefined, password: passwordError ?? undefined });
      return;
    }

    setSubmitting(true);
    setErrors({});
    try {
      const logged = await signIn(email, password);
      const destination = redirect ?? (logged.role === "admin" ? "/admin" : "/");
      navigate(destination, { replace: true });
    } catch (error) {
      setErrors({ form: error instanceof Error ? error.message : "Não foi possível entrar." });
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (demoEmail: string, demoPassword: string) => {
    setEmail(demoEmail);
    setPassword(demoPassword);
    setErrors({});
  };

  return (
    <AuthLayout
      title="Bem-vindo de volta."
      subtitle="Entre para acompanhar seus pedidos, salvar endereços e matar a fome."
      alternate={
        <p className="text-center text-sm text-carvao-500">
          Ainda não tem conta?{" "}
          <Link
            to={redirect ? `/cadastro?redirect=${encodeURIComponent(redirect)}` : "/cadastro"}
            className="font-semibold text-brasa-700 underline-offset-2 hover:underline"
          >
            Criar conta grátis
          </Link>
        </p>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {errors.form ? (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-vinho-200 bg-vinho-50 px-3.5 py-3 text-sm text-vinho-700"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{errors.form}</span>
          </div>
        ) : null}

        <Input
          label="E-mail"
          type="email"
          autoComplete="email"
          placeholder="voce@email.com"
          icon={Mail}
          value={email}
          onChange={(event) => {
            setEmail(event.target.value);
            setErrors((current) => ({ ...current, email: undefined, form: undefined }));
          }}
          error={errors.email}
        />

        <Input
          label="Senha"
          type={showPassword ? "text" : "password"}
          autoComplete="current-password"
          placeholder="Sua senha"
          icon={KeyRound}
          value={password}
          onChange={(event) => {
            setPassword(event.target.value);
            setErrors((current) => ({ ...current, password: undefined, form: undefined }));
          }}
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

        <Button type="submit" size="lg" className="w-full" loading={submitting}>
          {!submitting ? <LogIn className="h-4 w-4" /> : null}
          Entrar na minha conta
        </Button>
      </form>

      {mode === "demo" ? (
        <div className="mt-7 rounded-2xl border border-carvao-200 bg-white p-4">
          <div className="flex items-center gap-2">
            <span className="grid h-7 w-7 place-items-center rounded-lg bg-brasa-100 text-brasa-700">
              <Sparkles className="h-4 w-4" />
            </span>
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-carvao-700">
                Modo demonstração
              </p>
              <p className="text-[11px] text-carvao-400">
                Supabase ainda não configurado — use uma conta abaixo.
              </p>
            </div>
          </div>

          <div className="mt-3 space-y-2">
            <button
              type="button"
              onClick={() => fillDemo("admin@brasa.com", "admin123")}
              className="flex w-full items-center justify-between gap-3 rounded-xl border border-carvao-200 px-3 py-2.5 text-left transition hover:border-brasa-300 hover:bg-brasa-50"
            >
              <div className="flex items-center gap-2.5">
                <span className="grid h-8 w-8 place-items-center rounded-lg bg-carvao-950 text-creme">
                  <ShieldCheck className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-xs font-semibold text-carvao-950">Administrador</p>
                  <p className="text-[11px] text-carvao-500">admin@brasa.com · admin123</p>
                </div>
              </div>
              <span className="text-[10px] font-bold uppercase tracking-wide text-brasa-600">
                Usar
              </span>
            </button>

            <button
              type="button"
              onClick={() => fillDemo("cliente@brasa.com", "cliente123")}
              className="flex w-full items-center justify-between gap-3 rounded-xl border border-carvao-200 px-3 py-2.5 text-left transition hover:border-brasa-300 hover:bg-brasa-50"
            >
              <div className="flex items-center gap-2.5">
                <span className="grid h-8 w-8 place-items-center rounded-lg bg-brasa-100 text-brasa-700">
                  <LogIn className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-xs font-semibold text-carvao-950">Cliente</p>
                  <p className="text-[11px] text-carvao-500">cliente@brasa.com · cliente123</p>
                </div>
              </div>
              <span className="text-[10px] font-bold uppercase tracking-wide text-brasa-600">
                Usar
              </span>
            </button>
          </div>
        </div>
      ) : null}

      <div className="mt-6 flex items-start gap-2 text-[11px] leading-relaxed text-carvao-400">
        <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" />
        <p>
          Acesso protegido por autenticação. Contas de administrador são definidas pela
          equipe do restaurante.
        </p>
      </div>
    </AuthLayout>
  );
}
