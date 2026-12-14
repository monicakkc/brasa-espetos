import type { AppUser, ProfileUpdateInput, RegisterInput } from "@/types";

/**
 * MODO DEMO — autenticação local (localStorage), usada apenas quando as
 * variáveis do Supabase não estão configuradas. Não use em produção.
 */

const USERS_KEY = "brasa:demo:users:v1";
const SESSION_KEY = "brasa:demo:session:v1";
const AUTH_EVENT = "brasa:demo-auth";

interface DemoUser extends AppUser {
  password: string;
}

const seedUsers: DemoUser[] = [
  {
    id: "demo-admin",
    nome: "Marcos Brasa",
    email: "admin@brasa.com",
    role: "admin",
    telefone: "11999990000",
    whatsapp: "11999990000",
    cep: "01310100",
    endereco: "Av. Paulista",
    numero: "1000",
    complemento: "Loja 2",
    bairro: "Bela Vista",
    cidade: "São Paulo",
    estado: "SP",
    criadoEm: "2026-01-10T12:00:00.000Z",
    password: "admin123",
  },
  {
    id: "demo-cliente",
    nome: "Ana Souza",
    email: "cliente@brasa.com",
    role: "cliente",
    telefone: "11988887777",
    whatsapp: "11988887777",
    cep: "04538132",
    endereco: "Rua Itapaiúna",
    numero: "250",
    complemento: "Apto 71",
    bairro: "Vila Andrade",
    cidade: "São Paulo",
    estado: "SP",
    criadoEm: "2026-02-02T19:30:00.000Z",
    password: "cliente123",
  },
];

function readUsers(): DemoUser[] {
  try {
    const raw = localStorage.getItem(USERS_KEY);
    if (!raw) {
      localStorage.setItem(USERS_KEY, JSON.stringify(seedUsers));
      return [...seedUsers];
    }
    const parsed = JSON.parse(raw) as DemoUser[];
    if (!Array.isArray(parsed)) return [...seedUsers];
    return parsed;
  } catch {
    return [...seedUsers];
  }
}

function writeUsers(users: DemoUser[]) {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

function toPublicUser(user: DemoUser): AppUser {
  const { password: _password, ...rest } = user;
  return rest;
}

function emit() {
  window.dispatchEvent(new Event(AUTH_EVENT));
}

function delay(ms = 350) {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

export async function demoSignIn(email: string, password: string): Promise<AppUser> {
  await delay();
  const user = readUsers().find(
    (item) => item.email.toLowerCase() === email.trim().toLowerCase(),
  );
  if (!user || user.password !== password) {
    throw new Error("E-mail ou senha incorretos.");
  }
  localStorage.setItem(SESSION_KEY, user.id);
  emit();
  return toPublicUser(user);
}

export async function demoSignUp(input: RegisterInput): Promise<AppUser> {
  await delay(500);
  const users = readUsers();
  const exists = users.some(
    (item) => item.email.toLowerCase() === input.email.trim().toLowerCase(),
  );
  if (exists) throw new Error("Este e-mail já possui cadastro.");

  const { password, ...profile } = input;
  const user: DemoUser = {
    ...profile,
    email: profile.email.trim().toLowerCase(),
    nome: profile.nome.trim(),
    id: crypto.randomUUID(),
    role: "cliente",
    criadoEm: new Date().toISOString(),
    password,
  };
  writeUsers([...users, user]);
  localStorage.setItem(SESSION_KEY, user.id);
  emit();
  return toPublicUser(user);
}

export async function demoSignOut(): Promise<void> {
  localStorage.removeItem(SESSION_KEY);
  emit();
}

export async function demoUpdateProfile(
  userId: string,
  input: ProfileUpdateInput,
): Promise<AppUser> {
  await delay();
  const users = readUsers();
  const index = users.findIndex((item) => item.id === userId);
  if (index < 0) throw new Error("Não foi possível localizar sua conta.");
  users[index] = { ...users[index], ...input };
  writeUsers(users);
  emit();
  return toPublicUser(users[index]);
}

export async function demoDeleteAccount(userId: string): Promise<void> {
  await delay();
  const users = readUsers();
  const user = users.find((item) => item.id === userId);
  if (!user || user.role === "admin") {
    throw new Error("Esta conta não pode ser excluída por esta tela.");
  }

  writeUsers(users.filter((item) => item.id !== userId));
  localStorage.removeItem(SESSION_KEY);

  // A exclusão remove também pedidos e mensagens associados no modo demo.
  const orderKey = "brasa:demo:orders:v1";
  const messageKey = "brasa:demo:whatsapp:v1";
  try {
    const stored = JSON.parse(localStorage.getItem(orderKey) ?? "null") as
      | { version?: number; orders?: Array<{ id: string; clienteId: string }> }
      | null;
    const removedIds = new Set(
      (stored?.orders ?? [])
        .filter((order) => order.clienteId === userId)
        .map((order) => order.id),
    );
    if (stored?.orders) {
      localStorage.setItem(
        orderKey,
        JSON.stringify({
          ...stored,
          orders: stored.orders.filter((order) => order.clienteId !== userId),
        }),
      );
    }
    const messageStore = JSON.parse(localStorage.getItem(messageKey) ?? "null") as
      | { version?: number; messages?: Array<{ orderId: string; clienteId: string }> }
      | null;
    if (messageStore?.messages) {
      localStorage.setItem(
        messageKey,
        JSON.stringify({
          ...messageStore,
          messages: messageStore.messages.filter(
            (message) =>
              message.clienteId !== userId && !removedIds.has(message.orderId),
          ),
        }),
      );
    }
  } catch {
    // Não deixa um cache local inválido impedir a remoção da conta.
  }
  window.dispatchEvent(new Event("brasa:orders-changed"));
  window.dispatchEvent(new Event("brasa:whatsapp-changed"));
  emit();
}

export async function demoGetSession(): Promise<AppUser | null> {
  const id = localStorage.getItem(SESSION_KEY);
  if (!id) return null;
  const user = readUsers().find((item) => item.id === id);
  return user ? toPublicUser(user) : null;
}

export function demoSubscribe(onChange: (user: AppUser | null) => void): () => void {
  const handler = () => {
    void demoGetSession().then(onChange);
  };
  window.addEventListener(AUTH_EVENT, handler);
  return () => window.removeEventListener(AUTH_EVENT, handler);
}
