// Cliente do Supabase (criado só quando a nuvem está configurada).
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { cloudEnabled, SUPABASE_ANON_KEY, SUPABASE_URL } from './config';

let client: SupabaseClient | null = null;

/** Tempo máximo de uma chamada ao Supabase. */
export const CLOUD_TIMEOUT_MS = 15_000;

function fetchWithTimeout(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(new DOMException('Tempo esgotado ao falar com a nuvem', 'TimeoutError')), CLOUD_TIMEOUT_MS);
  init?.signal?.addEventListener('abort', () => ctrl.abort(init.signal!.reason), { once: true });
  return fetch(input, { ...init, signal: ctrl.signal }).finally(() => clearTimeout(timer));
}

export function getSupabase(): SupabaseClient | null {
  if (!cloudEnabled) return null;
  if (!client) {
    client = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: {
        // PKCE: o retorno do Google chega como ?code=..., sem conflitar com as rotas #nome
        flowType: 'pkce',
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        storageKey: 'onze-br-lendario:auth',
      },
      // nenhuma chamada à nuvem fica pendurada: sem resposta em 15 s, desiste
      // (o jogo segue como visitante e o botão de entrar continua disponível)
      global: { fetch: fetchWithTimeout },
    });
  }
  return client;
}
