-- ============================================================================
-- Migration: 0004_table_grants.sql
-- Descrição: Permissões explícitas de schema/tabelas para roles do Supabase
--            (o isolamento por tenant continua garantido via RLS)
-- ============================================================================

GRANT USAGE ON SCHEMA public TO authenticated, service_role;

-- Acesso administrativo completo do servidor (service_role ignora RLS)
GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO service_role;

-- Acesso de usuários autenticados sujeito obrigatoriamente às políticas RLS
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.organizations TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.organization_members TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.organization_settings TO authenticated;

-- audit_logs: usuários autenticados podem apenas consultar e inserir (nunca editar/excluir)
GRANT SELECT, INSERT ON TABLE public.audit_logs TO authenticated;
