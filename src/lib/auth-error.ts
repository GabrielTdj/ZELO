export type AuthFailureKind =
  | 'invalid-credentials'
  | 'email-not-confirmed'
  | 'rate-limited'
  | 'api-key-rejected'
  | 'network'
  | 'runtime'
  | 'unknown';

type AuthErrorShape = {
  code?: unknown;
  message?: unknown;
  name?: unknown;
  status?: unknown;
};

function errorShape(error: unknown): AuthErrorShape {
  return error && typeof error === 'object' ? error as AuthErrorShape : {};
}

function stringValue(value: unknown): string {
  return typeof value === 'string' ? value.toLowerCase() : '';
}

export function classifyAuthFailure(error: unknown): AuthFailureKind {
  const candidate = errorShape(error);
  const code = stringValue(candidate.code);
  const message = stringValue(candidate.message);
  const name = stringValue(candidate.name);
  const status = typeof candidate.status === 'number' ? candidate.status : undefined;

  if (code === 'email_not_confirmed' || code === 'provider_email_needs_verification' || message.includes('email not confirmed')) {
    return 'email-not-confirmed';
  }
  if (code === 'over_request_rate_limit' || code === 'over_email_send_rate_limit' || status === 429) {
    return 'rate-limited';
  }
  if (
    code === 'invalid_credentials'
    || name === 'authinvalidcredentialserror'
    || message.includes('invalid login credentials')
    || message.includes('email or password')
    || message.includes('credenciais inválidas')
    || message.includes('erro de login')
  ) {
    return 'invalid-credentials';
  }
  if (status === 401 && (message.includes('api key') || message.includes('jwt') || message.includes('unauthorized'))) {
    return 'api-key-rejected';
  }
  if (message.includes('not configured') || message.includes('placeholder') || message.includes('runtime')) {
    return 'runtime';
  }
  if (error instanceof TypeError || message.includes('failed to fetch') || message.includes('network') || message.includes('fetch') || message.includes('timeout') || message.includes('abort')) {
    return 'network';
  }
  return 'unknown';
}

export function authFailureMessage(kind: AuthFailureKind, locale: string): string {
  const english = locale.startsWith('en');
  const spanish = locale.startsWith('es');

  if (kind === 'invalid-credentials') {
    return english
      ? 'The sandbox rejected this email or password. Confirm that this account exists in Zelo Auth Sandbox and that you are using its password.'
      : spanish
        ? 'El sandbox rechazó este correo o contraseña. Confirma que la cuenta existe en Zelo Auth Sandbox y usa su contraseña.'
        : 'Erro de Login: Verifique suas credenciais. O Zelo Auth Sandbox recusou este e-mail ou senha; confirme que esta conta existe e use a senha dela.';
  }
  if (kind === 'email-not-confirmed') {
    return english
      ? 'This sandbox account still needs email confirmation.'
      : spanish
        ? 'Esta cuenta del sandbox todavía necesita confirmación por correo.'
        : 'Esta conta do sandbox ainda precisa de confirmação por e-mail.';
  }
  if (kind === 'rate-limited') {
    return english
      ? 'Too many authentication attempts. Wait a moment and try again.'
      : spanish
        ? 'Demasiados intentos de autenticación. Espera un momento e inténtalo de nuevo.'
        : 'Muitas tentativas de autenticação. Aguarde um momento e tente novamente.';
  }
  if (kind === 'api-key-rejected') {
    return english
      ? 'The public key was rejected by the configured Supabase project. The Project URL and key must belong to the same sandbox.'
      : spanish
        ? 'La clave pública fue rechazada por el proyecto Supabase configurado. La URL y la clave deben pertenecer al mismo sandbox.'
        : 'A chave pública foi rejeitada pelo projeto Supabase configurado. A Project URL e a chave precisam ser do mesmo sandbox.';
  }
  if (kind === 'network') {
    return english
      ? 'The browser could not reach Supabase Auth. Check the sandbox connection and try again.'
      : spanish
        ? 'El navegador no pudo alcanzar Supabase Auth. Verifica la conexión del sandbox e inténtalo de nuevo.'
        : 'O navegador não conseguiu alcançar o Supabase Auth. Verifique a conexão com o sandbox e tente novamente.';
  }
  if (kind === 'runtime') {
    return english
      ? 'The local Supabase configuration was not loaded. Restart the local server and try again.'
      : spanish
        ? 'La configuración local de Supabase no se cargó. Reinicia el servidor local e inténtalo de nuevo.'
        : 'A configuração local do Supabase não foi carregada. Reinicie o servidor local e tente novamente.';
  }
  return english
    ? 'Unable to complete authentication. Check the sandbox account and try again.'
    : spanish
      ? 'No se pudo completar la autenticación. Verifica la cuenta del sandbox e inténtalo de nuevo.'
      : 'Não foi possível concluir a autenticação. Verifique a conta do sandbox e tente novamente.';
}

export function safeAuthFailureMeta(error: unknown): { kind: AuthFailureKind; status?: number; code?: string } {
  const candidate = errorShape(error);
  const meta: { kind: AuthFailureKind; status?: number; code?: string } = {
    kind: classifyAuthFailure(error),
  };
  if (typeof candidate.status === 'number') meta.status = candidate.status;
  if (typeof candidate.code === 'string' && candidate.code.length <= 80) meta.code = candidate.code;
  return meta;
}
