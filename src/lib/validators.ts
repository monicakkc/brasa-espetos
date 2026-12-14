import { onlyDigits } from "./utils";

export const UF_LIST = [
  "AC", "AL", "AP", "AM", "BA", "CE", "DF", "ES", "GO", "MA", "MT", "MS",
  "MG", "PA", "PB", "PR", "PE", "PI", "RJ", "RN", "RS", "RO", "RR", "SC",
  "SP", "SE", "TO",
];

const NAME_REGEX = /^[A-Za-zÀ-ÖØ-öø-ÿ\s]+$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function validateName(value: string): string | null {
  const nome = value.trim();
  if (!nome) return "Informe seu nome completo.";
  if (nome.length < 2) return "O nome deve ter pelo menos 2 caracteres.";
  if (!NAME_REGEX.test(nome)) {
    return "Use apenas letras e acentos — sem números ou caracteres especiais.";
  }
  return null;
}

export function validateEmail(value: string): string | null {
  const email = value.trim();
  if (!email) return "Informe seu e-mail.";
  if (!EMAIL_REGEX.test(email)) return "Informe um e-mail válido (ex.: nome@email.com).";
  return null;
}

export function validatePhone(value: string): string | null {
  const digits = onlyDigits(value);
  if (!digits) return "Informe seu telefone.";
  if (digits.length < 10 || digits.length > 11) return "Telefone deve ter DDD + número (10 ou 11 dígitos).";
  return null;
}

export function validateWhatsapp(value: string): string | null {
  const digits = onlyDigits(value);
  if (!digits) return "Informe seu WhatsApp.";
  if (digits.length < 10 || digits.length > 11) return "WhatsApp deve ter DDD + número (10 ou 11 dígitos).";
  return null;
}

export function validateCep(value: string): string | null {
  const digits = onlyDigits(value);
  if (!digits) return "Informe seu CEP.";
  if (digits.length !== 8) return "CEP deve conter 8 dígitos.";
  return null;
}

export function validateRequired(value: string, field: string): string | null {
  if (!value.trim()) return `Informe ${field}.`;
  return null;
}

export function validatePassword(value: string): string | null {
  if (!value) return "Crie uma senha.";
  if (value.length < 6) return "A senha deve ter pelo menos 6 caracteres.";
  return null;
}

export function validatePasswordConfirm(password: string, confirm: string): string | null {
  if (!confirm) return "Confirme sua senha.";
  if (password !== confirm) return "As senhas não conferem.";
  return null;
}

export function translateAuthError(message: string): string {
  const normalized = message.toLowerCase();
  if (normalized.includes("invalid login credentials")) return "E-mail ou senha incorretos.";
  if (normalized.includes("email not confirmed")) return "Confirme seu e-mail antes de entrar.";
  if (normalized.includes("user already registered")) return "Este e-mail já possui cadastro.";
  if (normalized.includes("password should be")) return "A senha é fraca. Use pelo menos 6 caracteres.";
  if (normalized.includes("rate limit")) return "Muitas tentativas. Aguarde um instante e tente novamente.";
  if (normalized.includes("failed to fetch")) return "Não foi possível conectar. Verifique sua internet.";
  return message;
}
