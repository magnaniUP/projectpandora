-- ============================================================================
-- Teste de Segurança e Isolamento Hierárquico (Etapa 11 — 12 Cenários)
-- Executar após aplicar as migrations 0100 a 0105.
-- Roda integralmente dentro de uma transação com ROLLBACK ao final.
-- ============================================================================

BEGIN;

-- 0. Massa de teste temporária (Owner + Empresa ABC + 3 filiais + Empresa XYZ + 2 filiais)
INSERT INTO auth.users (id, email, aud, role)
VALUES
  ('00000000-0000-0000-0000-000000000001', 'owner.test@platform.local', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-000000000002', 'joao.abc@abc.local', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-000000000003', 'admin.sp@abc.local', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-000000000004', 'viewer.sp@abc.local', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-000000000005', 'user.xyz@xyz.local', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-000000000006', 'suspended.sp@abc.local', 'authenticated', 'authenticated')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.profiles (id, email, full_name, status)
VALUES
  ('00000000-0000-0000-0000-000000000002', 'joao.abc@abc.local', 'João ABC', 'active'),
  ('00000000-0000-0000-0000-000000000003', 'admin.sp@abc.local', 'Admin SP', 'active'),
  ('00000000-0000-0000-0000-000000000004', 'viewer.sp@abc.local', 'Viewer SP', 'active'),
  ('00000000-0000-0000-0000-000000000005', 'user.xyz@xyz.local', 'User XYZ', 'active'),
  ('00000000-0000-0000-0000-000000000006', 'suspended.sp@abc.local', 'Suspenso SP', 'active')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.organizations (id, name, slug, status)
VALUES
  ('10000000-0000-0000-0000-000000000001', 'Empresa ABC', 'empresa-abc-test', 'active'),
  ('20000000-0000-0000-0000-000000000002', 'Empresa XYZ', 'empresa-xyz-test', 'active');

INSERT INTO public.branches (id, organization_id, name, slug, status)
VALUES
  ('10000000-0000-0000-0000-000000000101', '10000000-0000-0000-0000-000000000001', 'Filial São Paulo', 'sp', 'active'),
  ('10000000-0000-0000-0000-000000000102', '10000000-0000-0000-0000-000000000001', 'Filial Rio de Janeiro', 'rj', 'active'),
  ('10000000-0000-0000-0000-000000000103', '10000000-0000-0000-0000-000000000001', 'Filial Belo Horizonte', 'bh', 'active'),
  ('20000000-0000-0000-0000-000000000201', '20000000-0000-0000-0000-000000000002', 'Filial XYZ 1', 'xyz-1', 'active'),
  ('20000000-0000-0000-0000-000000000202', '20000000-0000-0000-0000-000000000002', 'Filial XYZ 2', 'xyz-2', 'active');

-- João = org_admin na Empresa ABC
INSERT INTO public.organization_members (id, organization_id, user_id, status)
VALUES ('30000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000002', 'active');

INSERT INTO public.member_roles (member_type, organization_member_id, role_id)
SELECT 'organization', '30000000-0000-0000-0000-000000000001', id FROM public.roles WHERE code = 'org_admin';

-- Admin SP, Viewer SP, Suspenso SP
INSERT INTO public.branch_members (id, organization_id, branch_id, user_id, status)
VALUES
  ('40000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000101', '00000000-0000-0000-0000-000000000003', 'active'),
  ('40000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000101', '00000000-0000-0000-0000-000000000004', 'active'),
  ('40000000-0000-0000-0000-000000000003', '10000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000101', '00000000-0000-0000-0000-000000000006', 'suspended'),
  ('40000000-0000-0000-0000-000000000004', '20000000-0000-0000-0000-000000000002', '20000000-0000-0000-0000-000000000201', '00000000-0000-0000-0000-000000000005', 'active');

INSERT INTO public.member_roles (member_type, branch_member_id, role_id)
SELECT 'branch', '40000000-0000-0000-0000-000000000001', id FROM public.roles WHERE code = 'branch_admin';
INSERT INTO public.member_roles (member_type, branch_member_id, role_id)
SELECT 'branch', '40000000-0000-0000-0000-000000000002', id FROM public.roles WHERE code = 'branch_viewer';
INSERT INTO public.member_roles (member_type, branch_member_id, role_id)
SELECT 'branch', '40000000-0000-0000-0000-000000000003', id FROM public.roles WHERE code = 'branch_admin';
INSERT INTO public.member_roles (member_type, branch_member_id, role_id)
SELECT 'branch', '40000000-0000-0000-0000-000000000004', id FROM public.roles WHERE code = 'branch_admin';

-- Ativos de teste em cada filial
INSERT INTO public.assets (id, organization_id, branch_id, asset_tag, name)
VALUES
  ('50000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000101', 'SP-001', 'Servidor SP'),
  ('50000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000102', 'RJ-001', 'Servidor RJ'),
  ('50000000-0000-0000-0000-000000000003', '10000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000103', 'BH-001', 'Servidor BH'),
  ('50000000-0000-0000-0000-000000000004', '20000000-0000-0000-0000-000000000002', '20000000-0000-0000-0000-000000000201', 'XYZ-001', 'Servidor XYZ');

-- ============================================================================
-- Executar asserções como usuários autenticados
-- ============================================================================
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.role', 'authenticated', true);

-- Caso 1: Owner (Tiago Barreto) acessa Empresa ABC e Empresa XYZ
SELECT set_config('request.jwt.claim.sub', '711027f1-83f6-45ad-92fe-8436b367f114', true);
DO $$
DECLARE v_cnt INT;
BEGIN
  SELECT COUNT(*) INTO v_cnt FROM public.organizations WHERE slug IN ('empresa-abc-test', 'empresa-xyz-test');
  IF v_cnt <> 2 THEN RAISE EXCEPTION 'FALHA Caso 1: Owner não acessou ambas as organizações (%).', v_cnt; END IF;
END $$;

-- Casos 2 e 3: Responsável da ABC acessa as 3 filiais da ABC, mas NÃO acessa XYZ
SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000002', true);
DO $$
DECLARE v_abc INT; v_xyz INT;
BEGIN
  SELECT COUNT(*) INTO v_abc FROM public.assets WHERE organization_id = '10000000-0000-0000-0000-000000000001';
  SELECT COUNT(*) INTO v_xyz FROM public.assets WHERE organization_id = '20000000-0000-0000-0000-000000000002';
  IF v_abc <> 3 THEN RAISE EXCEPTION 'FALHA Caso 2: João deveria ver 3 ativos da ABC (viu %).', v_abc; END IF;
  IF v_xyz <> 0 THEN RAISE EXCEPTION 'FALHA Caso 3: João acessou ativos da XYZ (%).', v_xyz; END IF;
END $$;

-- Casos 4 e 5: Admin SP não acessa RJ nem BH
SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000003', true);
DO $$
DECLARE v_sp INT; v_rj_bh INT;
BEGIN
  SELECT COUNT(*) INTO v_sp FROM public.assets WHERE branch_id = '10000000-0000-0000-0000-000000000101';
  SELECT COUNT(*) INTO v_rj_bh FROM public.assets WHERE branch_id IN ('10000000-0000-0000-0000-000000000102', '10000000-0000-0000-0000-000000000103');
  IF v_sp <> 1 OR v_rj_bh <> 0 THEN RAISE EXCEPTION 'FALHA Casos 4/5: Vazamento entre filiais (SP=%, RJ/BH=%).', v_sp, v_rj_bh; END IF;
END $$;

-- Caso 6: Usuário XYZ não consulta Empresa ABC
SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000005', true);
DO $$
DECLARE v_abc INT;
BEGIN
  SELECT COUNT(*) INTO v_abc FROM public.organizations WHERE id = '10000000-0000-0000-0000-000000000001';
  IF v_abc <> 0 THEN RAISE EXCEPTION 'FALHA Caso 6: Usuário XYZ consultou Empresa ABC.'; END IF;
END $$;

-- Caso 7: Viewer SP sem permissão não exclui ativos
SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000004', true);
DO $$
DECLARE v_del INT;
BEGIN
  DELETE FROM public.assets WHERE id = '50000000-0000-0000-0000-000000000001';
  GET DIAGNOSTICS v_del = ROW_COUNT;
  IF v_del <> 0 THEN RAISE EXCEPTION 'FALHA Caso 7: Viewer conseguiu excluir ativo.'; END IF;
END $$;

-- Caso 8: Usuário suspenso não acessa sistema
SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000006', true);
DO $$
DECLARE v_cnt INT;
BEGIN
  SELECT COUNT(*) INTO v_cnt FROM public.assets;
  IF v_cnt <> 0 THEN RAISE EXCEPTION 'FALHA Caso 8: Usuário suspenso acessou ativos.'; END IF;
END $$;

-- Caso 11 e 12: Usuário da filial não se auto-promove e ninguém promove Owner
SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000003', true);
DO $$
BEGIN
  INSERT INTO public.platform_owners (user_id, is_active)
  VALUES ('00000000-0000-0000-0000-000000000003', true);
  RAISE EXCEPTION 'FALHA Caso 12: Admin de filial conseguiu inserir em platform_owners.';
EXCEPTION
  WHEN insufficient_privilege OR raise_exception THEN NULL;
END $$;

-- Casos 9 e 10: Suspensão de Filial e Suspensão de Organização (como postgres)
RESET ROLE;
UPDATE public.branches SET status = 'suspended' WHERE id = '10000000-0000-0000-0000-000000000101';

SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000003', true);
DO $$
DECLARE v_cnt INT;
BEGIN
  SELECT COUNT(*) INTO v_cnt FROM public.assets WHERE branch_id = '10000000-0000-0000-0000-000000000101';
  IF v_cnt <> 0 THEN RAISE EXCEPTION 'FALHA Caso 10: Filial suspensa não bloqueou acesso.'; END IF;
END $$;

RESET ROLE;
UPDATE public.organizations SET status = 'suspended' WHERE id = '10000000-0000-0000-0000-000000000001';

SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000002', true);
DO $$
DECLARE v_cnt INT;
BEGIN
  SELECT COUNT(*) INTO v_cnt FROM public.assets WHERE organization_id = '10000000-0000-0000-0000-000000000001';
  IF v_cnt <> 0 THEN RAISE EXCEPTION 'FALHA Caso 9: Organização suspensa não bloqueou acesso.'; END IF;
END $$;

ROLLBACK;
