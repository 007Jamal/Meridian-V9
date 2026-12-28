-- Read-only schema inventory. No table rows or credential values are selected.
begin transaction read only;

select schemaname, tablename, rowsecurity
from pg_tables where schemaname in ('public', 'storage') order by 1, 2;

select table_schema, table_name, column_name, data_type, udt_name, is_nullable
from information_schema.columns where table_schema in ('public', 'storage')
order by table_schema, table_name, ordinal_position;

select schemaname, tablename, policyname, permissive, roles, cmd, qual, with_check
from pg_policies where schemaname in ('public', 'storage') order by 1, 2, 3;

select n.nspname as schema_name, c.relname as table_name, con.conname,
  pg_get_constraintdef(con.oid) as definition
from pg_constraint con join pg_class c on c.oid = con.conrelid
join pg_namespace n on n.oid = c.relnamespace
where n.nspname in ('public', 'storage') order by 1, 2, 3;

select schemaname, tablename, indexname, indexdef
from pg_indexes where schemaname in ('public', 'storage') order by 1, 2, 3;

select event_object_schema, event_object_table, trigger_name, action_timing,
  event_manipulation, action_statement
from information_schema.triggers where event_object_schema in ('public', 'storage')
order by 1, 2, 3;

-- Function signatures/security metadata only. Review bodies privately for secrets
-- before exporting their definitions into source control.
select n.nspname, p.proname, pg_get_function_identity_arguments(p.oid) as arguments,
  pg_get_function_result(p.oid) as result, p.prosecdef as security_definer,
  p.provolatile as volatility
from pg_proc p join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public' order by 1, 2, 3;

select table_schema, table_name, grantee, privilege_type
from information_schema.table_privileges
where table_schema in ('public', 'storage') order by 1, 2, 3, 4;

rollback;
