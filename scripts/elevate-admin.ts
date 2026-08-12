import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config({ path: '.env.local' });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceRoleKey || serviceRoleKey.includes('placeholder')) {
  console.error('❌ SUPABASE_SERVICE_ROLE_KEY ou NEXT_PUBLIC_SUPABASE_URL não configurados no .env.local.');
  process.exit(1);
}

const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
  auth: { persistSession: false }
});

async function main() {
  const targetEmail = process.argv[2];

  if (!targetEmail) {
    console.log('Uso: npx tsx scripts/elevate-admin.ts <email-do-usuario>');
    console.log('Buscando usuários cadastrados...');

    const { data: users, error } = await supabaseAdmin.from('user_profiles').select('*');
    if (error) {
      console.error('Erro ao consultar perfis:', error.message);
    } else {
      console.log('Perfis encontrados em user_profiles:', users);
    }
    return;
  }

  console.log(`Buscando usuário com e-mail: ${targetEmail}...`);

  // 1. Buscar id do usuário no auth.users
  const { data: authUsers, error: authError } = await supabaseAdmin.auth.admin.listUsers();
  if (authError) {
    console.error('Erro ao listar usuários auth:', authError.message);
    process.exit(1);
  }

  const user = authUsers.users.find(u => u.email?.toLowerCase() === targetEmail.toLowerCase());

  if (!user) {
    console.error(`❌ Usuário com e-mail ${targetEmail} não foi encontrado no Supabase Auth.`);
    console.log('Usuários disponíveis no projeto:');
    authUsers.users.forEach(u => console.log(` - ${u.email} (ID: ${u.id})`));
    process.exit(1);
  }

  console.log(`Usuário encontrado: ID = ${user.id}`);

  // 2. Atualizar a role para admin na tabela user_profiles
  const { data, error: updateError } = await supabaseAdmin
    .from('user_profiles')
    .upsert({ id: user.id, role: 'admin' })
    .select();

  if (updateError) {
    console.error('❌ Erro ao atualizar role para admin:', updateError.message);
    process.exit(1);
  }

  console.log(`✔ SUCESSO! O usuário ${targetEmail} (${user.id}) agora é ADMINISTRADOR ('admin').`);
}

main().catch(err => {
  console.error('Erro fatal:', err);
  process.exit(1);
});
