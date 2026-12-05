import { databaseService, DEFAULT_SYSTEM_CONFIG, normalizeDbEmail } from '../services/databaseService';

export const EMAILS_AUTORIZADOS: string[] = [];

export const UNAUTHORIZED_EMAIL_MESSAGE =
  `${DEFAULT_SYSTEM_CONFIG.texto_contato_gremio} ${DEFAULT_SYSTEM_CONFIG.texto_assinatura_externa}`.trim();

export function normalizeAuthorizedEmail(email: string): string {
  return normalizeDbEmail(email);
}

export function getAllAuthorizedEmails(): string[] {
  return databaseService
    .getAllAuthorizedUsersSync()
    .filter((u) => u.ativo)
    .map((u) => u.email);
}

export function isEmailAuthorized(email: string): boolean {
  const normalized = normalizeAuthorizedEmail(email);
  if (!normalized) return false;
  const user = databaseService.getAuthorizedUserSync(normalized);
  return Boolean(user && user.ativo);
}

export async function refreshAuthorizedEmails(): Promise<{
  emails: string[];
  syncedFromSheet: boolean;
}> {
  const users = await databaseService.getAuthorizedUsers();
  return {
    emails: users.filter((u) => u.ativo).map((u) => u.email),
    syncedFromSheet: databaseService.getStorageMode() === 'supabase'
  };
}
