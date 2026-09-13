import { NextRequest, NextResponse } from 'next/server';
import { supabase, isMockMode } from '@/lib/supabase';
import { supabaseAdmin } from '@/lib/supabase-admin';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const requestUrl = new URL(request.url);
  const origin = requestUrl.origin;
  const code = requestUrl.searchParams.get('code');
  const error = requestUrl.searchParams.get('error');
  const errorDescription = requestUrl.searchParams.get('error_description');
  const next = requestUrl.searchParams.get('next') ?? '/dashboard';

  // Sanitize next redirect to prevent Open Redirect vulnerabilities
  const safeNext = next.startsWith('/') && !next.startsWith('//') ? next : '/dashboard';

  // Handle OAuth provider errors (e.g., user cancelled login)
  if (error) {
    const errorMsg = errorDescription || error || 'Erro durante a autenticação social.';
    return NextResponse.redirect(`${origin}/login?error=${encodeURIComponent(errorMsg)}`);
  }

  if (!code) {
    return NextResponse.redirect(`${origin}/login?error=${encodeURIComponent('Código de autorização não fornecido.')}`);
  }

  try {
    const dbClient = supabaseAdmin;
    let userId: string | null = null;

    if (isMockMode) {
      // Mock mode OAuth handling
      userId = code.startsWith('mock-') ? `mock-user-${code.replace('mock-oauth-code-', '')}` : 'mock-user-oauth';
      
      const { data: existingProfile } = await dbClient
        .from('user_profiles')
        .select('id, client_id, role')
        .eq('id', userId)
        .maybeSingle();

      if (!existingProfile) {
        await dbClient.from('user_profiles').upsert({
          id: userId,
          role: 'user',
          client_id: null,
          accepted_terms_at: new Date().toISOString(),
          accepted_terms_version: 'v1.0',
          accepted_ip: request.headers.get('x-forwarded-for') || '127.0.0.1',
        } as any);
      }

      const redirectTarget = existingProfile?.client_id && safeNext === '/dashboard'
        ? `/dashboard?clientId=${existingProfile.client_id}`
        : safeNext;

      return NextResponse.redirect(`${origin}${redirectTarget}`);
    }

    // Exchange auth code for user session
    const { data: sessionData, error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);

    if (exchangeError || !sessionData.user) {
      console.error('OAuth code exchange failed:', exchangeError);
      return NextResponse.redirect(
        `${origin}/login?error=${encodeURIComponent(exchangeError?.message || 'Falha ao autenticar com o provedor social.')}`
      );
    }

    userId = sessionData.user.id;

    // Check existing profile in user_profiles
    const { data: existingProfile, error: profileFetchError } = await dbClient
      .from('user_profiles')
      .select('id, client_id, role')
      .eq('id', userId)
      .maybeSingle();

    if (profileFetchError) {
      console.warn('Could not fetch existing user profile during OAuth callback:', profileFetchError);
    }

    // If profile does not exist, create initial user profile record
    if (!existingProfile) {
      const forwardedFor = request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'social-auth-ip';
      const clientIp = forwardedFor.split(',')[0].trim();

      const { error: upsertError } = await dbClient.from('user_profiles').upsert({
        id: userId,
        role: 'user',
        client_id: null,
        accepted_terms_at: new Date().toISOString(),
        accepted_terms_version: 'v1.0',
        accepted_ip: clientIp,
      } as any);

      if (upsertError) {
        console.error('Error creating user profile after OAuth:', upsertError);
      }
    }

    // Determine target redirect URL
    let redirectPath = safeNext;
    if (existingProfile?.client_id && safeNext === '/dashboard') {
      redirectPath = `/dashboard?clientId=${existingProfile.client_id}`;
    }

    return NextResponse.redirect(`${origin}${redirectPath}`);
  } catch (err) {
    console.error('Unexpected error in OAuth callback route:', err);
    return NextResponse.redirect(
      `${origin}/login?error=${encodeURIComponent('Erro inesperado no processamento do login social.')}`
    );
  }
}
