import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { User } from "@supabase/supabase-js";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import {
  demoGetSession,
  demoDeleteAccount,
  demoSignIn,
  demoSignOut,
  demoSignUp,
  demoSubscribe,
  demoUpdateProfile,
} from "@/lib/demoAuth";
import type { AppUser, ProfileUpdateInput, RegisterInput, Role } from "@/types";
import { translateAuthError } from "@/lib/validators";

type AuthMode = "supabase" | "demo";

interface AuthContextValue {
  user: AppUser | null;
  loading: boolean;
  mode: AuthMode;
  isAdmin: boolean;
  signIn: (email: string, password: string) => Promise<AppUser>;
  signUp: (input: RegisterInput) => Promise<{ needsConfirmation: boolean }>;
  signOut: () => Promise<void>;
  updateProfile: (input: ProfileUpdateInput) => Promise<void>;
  deleteAccount: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

interface ProfileRow {
  id: string;
  nome: string | null;
  email: string | null;
  role: string | null;
  telefone: string | null;
  whatsapp: string | null;
  cep: string | null;
  endereco: string | null;
  numero: string | null;
  complemento: string | null;
  bairro: string | null;
  cidade: string | null;
  estado: string | null;
  created_at?: string | null;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function mapProfile(row: ProfileRow): AppUser {
  const role: Role = row.role === "admin" ? "admin" : "cliente";
  return {
    id: row.id,
    nome: row.nome?.trim() || row.email?.split("@")[0] || "Cliente",
    email: row.email ?? "",
    role,
    telefone: row.telefone ?? "",
    whatsapp: row.whatsapp ?? "",
    cep: row.cep ?? "",
    endereco: row.endereco ?? "",
    numero: row.numero ?? "",
    complemento: row.complemento ?? "",
    bairro: row.bairro ?? "",
    cidade: row.cidade ?? "",
    estado: row.estado ?? "",
    criadoEm: row.created_at ?? undefined,
  };
}

function profileFromAuthUser(authUser: User): AppUser {
  const meta = (authUser.user_metadata ?? {}) as Record<string, string | undefined>;
  return {
    id: authUser.id,
    nome: meta.nome?.trim() || authUser.email?.split("@")[0] || "Cliente",
    email: authUser.email ?? "",
    role: "cliente",
    telefone: meta.telefone ?? "",
    whatsapp: meta.whatsapp ?? "",
    cep: meta.cep ?? "",
    endereco: meta.endereco ?? "",
    numero: meta.numero ?? "",
    complemento: meta.complemento ?? "",
    bairro: meta.bairro ?? "",
    cidade: meta.cidade ?? "",
    estado: meta.estado ?? "",
    criadoEm: authUser.created_at,
  };
}

async function loadProfile(authUser: User): Promise<AppUser> {
  if (!supabase) return profileFromAuthUser(authUser);

  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", authUser.id)
    .maybeSingle();

  if (data) return mapProfile(data as ProfileRow);

  if (error && error.code !== "PGRST116") {
    console.warn("Não foi possível carregar o perfil:", error.message);
  }

  // Fallback caso o trigger do banco não tenha criado o perfil.
  const fallback = profileFromAuthUser(authUser);
  const { error: upsertError } = await supabase.from("profiles").upsert({
    id: fallback.id,
    nome: fallback.nome,
    email: fallback.email,
    telefone: fallback.telefone,
    whatsapp: fallback.whatsapp,
    cep: fallback.cep,
    endereco: fallback.endereco,
    numero: fallback.numero,
    complemento: fallback.complemento,
    bairro: fallback.bairro,
    cidade: fallback.cidade,
    estado: fallback.estado,
  });

  if (upsertError) {
    console.warn("Não foi possível criar o perfil automaticamente:", upsertError.message);
  }

  return fallback;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AppUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    if (!isSupabaseConfigured || !supabase) {
      void demoGetSession().then((sessionUser) => {
        if (!active) return;
        setUser(sessionUser);
        setLoading(false);
      });
      const unsubscribe = demoSubscribe((sessionUser) => {
        if (active) setUser(sessionUser);
      });
      return () => {
        active = false;
        unsubscribe();
      };
    }

    void supabase.auth.getSession().then(async ({ data }) => {
      if (!active) return;
      if (data.session?.user) {
        const profile = await loadProfile(data.session.user);
        if (active) setUser(profile);
      }
      if (active) setLoading(false);
    });

    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
      // Executa fora do callback para evitar deadlock do client do Supabase.
      window.setTimeout(async () => {
        if (!active) return;
        if (!session?.user) {
          setUser(null);
          return;
        }
        const profile = await loadProfile(session.user);
        if (active) setUser(profile);
      }, 0);
    });

    return () => {
      active = false;
      authListener.subscription.unsubscribe();
    };
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    if (!isSupabaseConfigured || !supabase) {
      const logged = await demoSignIn(email, password);
      setUser(logged);
      return logged;
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error) throw new Error(translateAuthError(error.message));
    if (!data.user) throw new Error("Não foi possível iniciar a sessão.");

    const profile = await loadProfile(data.user);
    setUser(profile);
    return profile;
  }, []);

  const signUp = useCallback(async (input: RegisterInput) => {
    if (!isSupabaseConfigured || !supabase) {
      const created = await demoSignUp(input);
      setUser(created);
      return { needsConfirmation: false };
    }

    const { password, ...profile } = input;
    const { data, error } = await supabase.auth.signUp({
      email: input.email.trim(),
      password,
      options: {
        data: {
          ...profile,
          nome: input.nome.trim(),
          email: input.email.trim().toLowerCase(),
        },
      },
    });
    if (error) throw new Error(translateAuthError(error.message));

    if (data.session?.user) {
      const loaded = await loadProfile(data.session.user);
      setUser(loaded);
      return { needsConfirmation: false };
    }

    return { needsConfirmation: true };
  }, []);

  const signOut = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) {
      await demoSignOut();
    } else {
      const { error } = await supabase.auth.signOut();
      if (error) throw new Error(translateAuthError(error.message));
    }
    setUser(null);
  }, []);

  const refreshProfile = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) {
      setUser(await demoGetSession());
      return;
    }
    const { data } = await supabase.auth.getUser();
    if (data.user) setUser(await loadProfile(data.user));
  }, []);

  const updateProfile = useCallback(
    async (input: ProfileUpdateInput) => {
      if (!user) throw new Error("Entre na sua conta para alterar seus dados.");
      if (!isSupabaseConfigured || !supabase) {
        setUser(await demoUpdateProfile(user.id, input));
        return;
      }

      const { error } = await supabase
        .from("profiles")
        .update({
          nome: input.nome.trim(),
          telefone: input.telefone,
          whatsapp: input.whatsapp,
          cep: input.cep,
          endereco: input.endereco.trim(),
          numero: input.numero.trim(),
          complemento: input.complemento.trim(),
          bairro: input.bairro.trim(),
          cidade: input.cidade.trim(),
          estado: input.estado,
        })
        .eq("id", user.id);
      if (error) throw new Error(error.message);
      await refreshProfile();
    },
    [user, refreshProfile],
  );

  const deleteAccount = useCallback(async () => {
    if (!user) throw new Error("Entre na sua conta para excluir a conta.");
    if (!isSupabaseConfigured || !supabase) {
      await demoDeleteAccount(user.id);
    } else {
      const { error } = await supabase.rpc("delete_my_account");
      if (error) throw new Error(error.message);
      // Limpa o token local: a sessão atual não deve continuar aberta após a remoção.
      await supabase.auth.signOut({ scope: "local" });
    }
    setUser(null);
  }, [user]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      loading,
      mode: isSupabaseConfigured ? "supabase" : "demo",
      isAdmin: user?.role === "admin",
      signIn,
      signUp,
      signOut,
      updateProfile,
      deleteAccount,
      refreshProfile,
    }),
    [user, loading, signIn, signUp, signOut, updateProfile, deleteAccount, refreshProfile],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth deve ser usado dentro de AuthProvider.");
  return context;
}
