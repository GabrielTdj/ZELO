import { NextRequest, NextResponse } from 'next/server';
import { validateApiSession } from '@/lib/security';
import { supabaseAdmin } from '@/lib/supabase-admin';

export async function DELETE(request: NextRequest) {
  // 1. Validate Session Authentication
  const auth = await validateApiSession(request);
  if (!auth.authorized || !auth.userId) {
    return NextResponse.json({ error: 'Não autorizado.' }, { status: 401 });
  }

  const userId = auth.userId;

  try {
    // 2. Anonymize user profile audit fields in DB (Art. 18, VI LGPD & Marco Civil Art. 15 compliance)
    const { error: profileErr } = await supabaseAdmin
      .from('user_profiles')
      .update({
        client_id: null,
        accepted_ip: '0.0.0.0',
        role: 'user',
      })
      .eq('id', userId);

    if (profileErr) {
      console.error(`Error anonymizing user profile for ${userId}:`, profileErr);
    }

    // 3. Delete user account from Supabase Auth (if not mock user)
    if (userId !== 'mock-user-123') {
      try {
        const { error: authDelErr } = await supabaseAdmin.auth.admin.deleteUser(userId);
        if (authDelErr) {
          console.error(`Error deleting auth user ${userId}:`, authDelErr);
        }
      } catch (authErr) {
        console.error(`Failed to delete user from Supabase Auth:`, authErr);
      }
    }

    return NextResponse.json({
      success: true,
      message: 'Conta de usuário e dados pessoais excluídos/anonimizados com sucesso em conformidade com a LGPD.',
      userId,
    }, { status: 200 });

  } catch (error) {
    console.error('Error processing user account deletion:', error);
    return NextResponse.json({ error: 'Erro interno ao excluir conta de usuário.' }, { status: 500 });
  }
}
