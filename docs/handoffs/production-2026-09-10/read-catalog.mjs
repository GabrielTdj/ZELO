export async function readApplicationCatalog(client) {
  const queries = {
    tablesAndRls: `
      SELECT c.relname AS table_name, c.relrowsecurity AS rls_enabled, c.relforcerowsecurity AS rls_forced
      FROM pg_class c
      JOIN pg_namespace n ON n.oid = c.relnamespace
      WHERE n.nspname = 'public' AND c.relkind = 'r'
      ORDER BY c.relname
    `,
    columns: `
      SELECT table_name, column_name, data_type, udt_name, is_nullable, column_default
      FROM information_schema.columns
      WHERE table_schema = 'public'
      ORDER BY table_name, column_name
    `,
    constraints: `
      SELECT relation.relname AS table_name, constraint_record.conname AS constraint_name,
             constraint_record.contype AS constraint_type,
             pg_get_constraintdef(constraint_record.oid, true) AS definition
      FROM pg_constraint constraint_record
      JOIN pg_class relation ON relation.oid = constraint_record.conrelid
      JOIN pg_namespace namespace_record ON namespace_record.oid = relation.relnamespace
      WHERE namespace_record.nspname = 'public'
      ORDER BY relation.relname, constraint_record.conname
    `,
    indexes: `
      SELECT tablename AS table_name, indexname AS index_name, indexdef AS definition
      FROM pg_indexes
      WHERE schemaname = 'public'
      ORDER BY tablename, indexname
    `,
    policies: `
      SELECT tablename AS table_name, policyname AS policy_name, permissive, roles, cmd, qual, with_check
      FROM pg_policies
      WHERE schemaname = 'public'
      ORDER BY tablename, policyname
    `,
    tablePrivileges: `
      SELECT table_name, grantee, privilege_type, is_grantable
      FROM information_schema.table_privileges
      WHERE table_schema = 'public' AND grantee IN ('anon', 'authenticated', 'service_role')
      ORDER BY table_name, grantee, privilege_type
    `,
    columnPrivileges: `
      SELECT table_name, column_name, grantee, privilege_type, is_grantable
      FROM information_schema.column_privileges
      WHERE table_schema = 'public' AND grantee IN ('anon', 'authenticated', 'service_role')
      ORDER BY table_name, column_name, grantee, privilege_type
    `,
    triggers: `
      SELECT relation.relname AS table_name, trigger_record.tgname AS trigger_name,
             pg_get_triggerdef(trigger_record.oid, true) AS definition
      FROM pg_trigger trigger_record
      JOIN pg_class relation ON relation.oid = trigger_record.tgrelid
      JOIN pg_namespace namespace_record ON namespace_record.oid = relation.relnamespace
      WHERE namespace_record.nspname IN ('public', 'auth') AND NOT trigger_record.tgisinternal
      ORDER BY namespace_record.nspname, relation.relname, trigger_record.tgname
    `,
    privateFunctions: `
      SELECT procedure_record.proname AS function_name,
             pg_get_function_identity_arguments(procedure_record.oid) AS arguments,
             language_record.lanname AS language,
             procedure_record.prosecdef AS security_definer,
             procedure_record.provolatile AS volatility
      FROM pg_proc procedure_record
      JOIN pg_namespace namespace_record ON namespace_record.oid = procedure_record.pronamespace
      JOIN pg_language language_record ON language_record.oid = procedure_record.prolang
      WHERE namespace_record.nspname = 'private'
      ORDER BY procedure_record.proname, arguments
    `,
  };

  const catalog = {};
  for (const [name, query] of Object.entries(queries)) {
    let rows = (await client.query(query)).rows;
    if (name === 'policies') {
      rows = rows.map(({ policy_name: _policyName, ...policy }) => policy);
      const uniquePolicies = new Map(rows.map(policy => [JSON.stringify(policy), policy]));
      rows = [...uniquePolicies.values()].sort((left, right) => JSON.stringify(left).localeCompare(JSON.stringify(right), 'en'));
    }
    catalog[name] = rows;
  }
  return catalog;
}
