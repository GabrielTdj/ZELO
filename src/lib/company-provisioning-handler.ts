import { NextRequest, NextResponse } from 'next/server';
import { parseCompanyProvisioningInput, type CompanyProvisioningInput } from './company-provisioning-policy';

export interface CompanyProvisioningResult {
  clientId: string;
  replayed: boolean;
  mode: 'persisted' | 'simulated';
}

export interface CompanyProvisioningDependencies {
  authenticate(request: NextRequest): Promise<{
    authorized: boolean;
    userId?: string;
    profile?: { id: string; role: string; client_id?: string | null } | null;
  }>;
  provision(request: NextRequest, actorId: string, input: CompanyProvisioningInput): Promise<
    { result: CompanyProvisioningResult; errorCode?: never } | { result?: never; errorCode: string }
  >;
}

const reply = (body: object, status: number) => NextResponse.json(body, {
  status, headers: { 'Cache-Control': 'private, no-store' },
});

export async function handleCompanyProvisioning(request: NextRequest, deps: CompanyProvisioningDependencies) {
  try {
    const auth = await deps.authenticate(request);
    if (!auth.authorized || !auth.userId || !auth.profile || auth.profile.id !== auth.userId) return reply({ error: 'Sessão inválida. Entre novamente.' }, 401);
    if (auth.profile.role !== 'admin') return reply({ error: 'Acesso administrativo necessário.' }, 403);
    if (request.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json') return reply({ error: 'Envie JSON.' }, 415);

    // Limit bytes while consuming the stream, even without Content-Length.
    const reader = request.body?.getReader();
    if (!reader) return reply({ error: 'Dados de cadastro inválidos.' }, 400);
    let bytes = 0;
    const chunks: Uint8Array[] = [];
    try {
      while (true) {
        const part = await reader.read();
        if (part.done) break;
        bytes += part.value.byteLength;
        if (bytes > 4096) {
          await reader.cancel();
          return reply({ error: 'Dados de cadastro excedem o limite.' }, 413);
        }
        chunks.push(part.value);
      }
    } finally { reader.releaseLock(); }
    let body: unknown;
    try { body = JSON.parse(Buffer.concat(chunks).toString('utf8')); }
    catch { return reply({ error: 'Dados de cadastro inválidos.' }, 400); }
    const input = parseCompanyProvisioningInput(body);
    if (!input) return reply({ error: 'Confira nome, identificador e aceite dos documentos atuais.' }, 400);

    const outcome = await deps.provision(request, auth.userId, input);
    if (outcome.errorCode) {
      if (outcome.errorCode === '42501') return reply({ error: 'Cadastro não autorizado para esta conta.' }, 403);
      if (outcome.errorCode === '22023') return reply({ error: 'Dados ou versões dos documentos inválidos. Recarregue a página.' }, 400);
      if (outcome.errorCode === '23505') return reply({ error: 'Cadastro em conflito. Verifique seu painel ou escolha outro identificador.' }, 409);
      return reply({ error: 'Não foi possível confirmar o cadastro. Tente novamente com os mesmos dados.' }, 503);
    }
    if (!outcome.result) return reply({ error: 'Não foi possível confirmar o cadastro.' }, 503);
    return reply(outcome.result, outcome.result.replayed ? 200 : 201);
  } catch {
    // No database details, bearer, user data or unverified success in the response/log.
    return reply({ error: 'Não foi possível confirmar o cadastro. Tente novamente com os mesmos dados.' }, 503);
  }
}
