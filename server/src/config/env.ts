import 'dotenv/config'

export const env = {
  port: Number(process.env.PORT ?? 3333),
  host: process.env.HOST ?? '0.0.0.0',
  nodeEnv: process.env.NODE_ENV ?? 'development',
  // Endereços do painel liberados no CORS em produção (separados por vírgula)
  webOrigins: (process.env.WEB_ORIGIN ?? 'http://localhost:5173')
    .split(',')
    .map((origem) => origem.trim().toLowerCase().replace(/\/$/, ''))
    .filter(Boolean),
  supabaseUrl: process.env.SUPABASE_URL ?? '',
  // Chave de serviço: ignora RLS. Nunca expor no front-end.
  supabaseServiceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY ?? '',
  // Chave pública (a mesma do front): usada para consultar como o usuário logado, sob a RLS.
  supabaseAnonKey: process.env.SUPABASE_ANON_KEY ?? '',
}
