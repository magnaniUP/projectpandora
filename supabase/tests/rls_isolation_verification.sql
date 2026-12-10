-- ============================================================================
-- Teste Verificável de Isolamento Multi-Tenant e Políticas RLS
-- Executar após aplicar as migrations 0001, 0002 e 0003.
-- Toda a execução ocorre dentro de uma transação com ROLLBACK ao final.
-- ============================================================================

BEGIN;

-- 1. Massa de dados temporária como superuser/postgres
INSERT INTO auth.users (id, email, aud, role)
VALUES
  ('11111111-1111-1111-1111-111111111111', 'usera@org1.test', 'authenticated', 'authenticated'),
  ('22222222-2222-2222-2222-222222222222', 'userb@org2.test', 'authenticated', 'authenticated'),
  ('33333333-3333-3333-3333-333333333333', 'viewer@org1.test', 'authenticated', 'authenticated')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.profiles (id, full_name, email)
VALUES
  ('11111111-1111-1111-1111-111111111111', 'Usuário A (Owner Org 1)', 'usera@org1.test'),
  ('22222222-2222-2222-2222-222222222222', 'Usuário B (Owner Org 2)', 'userb@org2.test'),
  ('33333333-3333-3333-3333-333333333333', 'Usuário Viewer (Viewer Org 1)', 'viewer@org1.test');

INSERT INTO public.organizations (id, name, slug)
VALUES
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Organização Alpha', 'org-alpha-test'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Organização Beta', 'org-beta-test');

INSERT INTO public.organization_members (organization_id, user_id, role, status)
VALUES
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11111111-1111-1111-1111-111111111111', 'owner', 'active'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '33333333-3333-3333-3333-333333333333', 'viewer', 'active'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '22222222-2222-2222-2222-222222222222', 'owner', 'active');

INSERT INTO public.audit_logs (id, organization_id, user_id, action, entity_type, description)
VALUES
  ('99999999-9999-9999-9999-999999999999', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11111111-1111-1111-1111-111111111111', 'CREATE', 'organization', 'Log inicial Alpha');

-- ============================================================================
-- 2. Simular Usuário A (authenticated)
-- ============================================================================
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', true);
SELECT set_config('request.jwt.claim.role', 'authenticated', true);

-- Teste 1: Usuário A acessa sua organização (esperado: 1) e NÃO acessa Org Beta (esperado: 0)
DO $$
DECLARE
  v_count_own INT;
  v_count_other INT;
BEGIN
  SELECT COUNT(*) INTO v_count_own FROM public.organizations WHERE id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
  SELECT COUNT(*) INTO v_count_other FROM public.organizations WHERE id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';

  IF v_count_own <> 1 THEN
    RAISE EXCEPTION 'FALHA Teste 1a: Usuário A deveria ver sua organização (encontrado: %)', v_count_own;
  END IF;
  IF v_count_other <> 0 THEN
    RAISE EXCEPTION 'FALHA Teste 1b: Usuário A não deveria ver outra organização (encontrado: %)', v_count_other;
  END IF;
END $$;

-- Teste 2: Usuário A não visualiza membros da Org Beta (esperado: 0)
DO $$
DECLARE
  v_other_members INT;
BEGIN
  SELECT COUNT(*) INTO v_other_members
  FROM public.organization_members
  WHERE organization_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';

  IF v_other_members <> 0 THEN
    RAISE EXCEPTION 'FALHA Teste 2: Usuário A visualizou membros de outra organização';
  END IF;
END $$;

-- Teste 3: Usuário A não consegue se auto-adicionar à Org Beta
DO $$
BEGIN
  INSERT INTO public.organization_members (organization_id, user_id, role)
  VALUES ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '11111111-1111-1111-1111-111111111111', 'owner');
  RAISE EXCEPTION 'FALHA Teste 3: Usuário A conseguiu se inserir em outra organização sem autorização';
EXCEPTION
  WHEN insufficient_privilege THEN
    NULL; -- Comportamento esperado (bloqueado por RLS)
END $$;

-- ============================================================================
-- 3. Simular Usuário Viewer da Org Alpha (sem permissão administrativa)
-- ============================================================================
SELECT set_config('request.jwt.claim.sub', '33333333-3333-3333-3333-333333333333', true);

-- Teste 4: Viewer não consegue alterar papéis de membros
DO $$
DECLARE
  v_updated INT;
BEGIN
  UPDATE public.organization_members
  SET role = 'owner'
  WHERE user_id = '33333333-3333-3333-3333-333333333333';
  GET DIAGNOSTICS v_updated = ROW_COUNT;

  IF v_updated <> 0 THEN
    RAISE EXCEPTION 'FALHA Teste 4: Usuário sem permissão conseguiu alterar membros';
  END IF;
END $$;

-- Teste 5: Usuário comum não consegue editar nem excluir audit_logs
DO $$
DECLARE
  v_updated INT;
  v_deleted INT;
BEGIN
  UPDATE public.audit_logs
  SET description = 'Tentativa de adulteração'
  WHERE id = '99999999-9999-9999-9999-999999999999';
  GET DIAGNOSTICS v_updated = ROW_COUNT;

  DELETE FROM public.audit_logs
  WHERE id = '99999999-9999-9999-9999-999999999999';
  GET DIAGNOSTICS v_deleted = ROW_COUNT;

  IF v_updated <> 0 OR v_deleted <> 0 THEN
    RAISE EXCEPTION 'FALHA Teste 5: Usuário comum conseguiu alterar/excluir audit_logs';
  END IF;
END $$;

-- ============================================================================
-- 4. Simular acesso anônimo (sem autenticação)
-- ============================================================================
RESET ROLE;
SET LOCAL ROLE anon;

DO $$
DECLARE
  v_anon_orgs INT;
BEGIN
  SELECT COUNT(*) INTO v_anon_orgs FROM public.organizations;
  IF v_anon_orgs <> 0 THEN
    RAISE EXCEPTION 'FALHA Teste 6: Acesso anônimo retornou organizações';
  END IF;
EXCEPTION
  WHEN insufficient_privilege THEN
    NULL; -- Também aceitável caso anon não possua GRANT SELECT
END $$;

ROLLBACK;
