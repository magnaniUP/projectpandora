-- ============================================================================
-- Migration: 0008_cmdb_advanced_specs_and_relationships.sql
-- Descrição:
--   Evolução da Etapa 07 (CMDB Avançada) preservando registros existentes:
--   1. Adiciona category em ci_types e amplia tipos especializados
--   2. Adiciona campos comuns (identificação, responsabilidade, localização,
--      operação, segurança, controle) e JSONB specifications em configuration_items
--   3. Amplia tipos semânticos de relacionamento e adiciona description/status
-- ============================================================================

-- 1. Ampliar ci_types com categoria e novos tipos especializados
ALTER TABLE public.ci_types
  ADD COLUMN IF NOT EXISTS category TEXT NOT NULL DEFAULT 'Infraestrutura';

UPDATE public.ci_types SET category = 'Hardware & Servidores', name = 'Servidores Físicos' WHERE slug = 'server';
UPDATE public.ci_types SET category = 'Hardware & Servidores' WHERE slug IN ('hardware', 'computer', 'notebook', 'printer');
UPDATE public.ci_types SET category = 'Rede & Conectividade' WHERE slug = 'network_device';
UPDATE public.ci_types SET category = 'Software & Aplicações' WHERE slug IN ('software', 'application');
UPDATE public.ci_types SET category = 'Serviços & Dados' WHERE slug IN ('it_service', 'database');
UPDATE public.ci_types SET category = 'Infraestrutura' WHERE slug = 'infrastructure';

INSERT INTO public.ci_types (slug, name, category, requires_serial, requires_hardware_specs, sort_order)
VALUES
  ('virtual_server', 'Servidores Virtuais (VM)', 'Hardware & Servidores', false, false, 25),
  ('router', 'Roteadores', 'Rede & Conectividade', true, true, 52),
  ('firewall', 'Firewalls e Segurança', 'Rede & Conectividade', true, true, 54),
  ('access_point', 'Access Points e Wi-Fi', 'Rede & Conectividade', true, true, 56),
  ('storage', 'Storage e Armazenamento', 'Infraestrutura', true, true, 65),
  ('mobile_device', 'Dispositivos Móveis', 'Hardware & Servidores', true, true, 68),
  ('datacenter', 'Datacenters', 'Infraestrutura', false, false, 115),
  ('rack', 'Racks', 'Infraestrutura', false, true, 120),
  ('backup_system', 'Sistemas de Backup', 'Infraestrutura', false, false, 125),
  ('ups', 'Nobreaks e UPS', 'Infraestrutura', true, true, 130),
  ('telecom', 'Equipamentos de Telecom', 'Rede & Conectividade', true, true, 135),
  ('internet_link', 'Links de Internet / Circuitos', 'Rede & Conectividade', false, false, 140),
  ('cloud_resource', 'Recursos Cloud', 'Cloud & Virtualização', false, false, 145),
  ('container', 'Containers', 'Cloud & Virtualização', false, false, 150),
  ('cluster', 'Clusters', 'Cloud & Virtualização', false, false, 155),
  ('operating_system', 'Sistemas Operacionais', 'Software & Aplicações', false, false, 160),
  ('digital_certificate', 'Certificados Digitais (Metadados)', 'Segurança', false, false, 165)
ON CONFLICT (slug) DO NOTHING;

-- 2. Campos comuns e JSONB specifications em configuration_items
ALTER TABLE public.configuration_items
  ADD COLUMN IF NOT EXISTS alternative_name TEXT,
  ADD COLUMN IF NOT EXISTS subcategory TEXT,
  ADD COLUMN IF NOT EXISTS tags TEXT[] NOT NULL DEFAULT '{}'::text[],
  ADD COLUMN IF NOT EXISTS external_id TEXT,
  ADD COLUMN IF NOT EXISTS department TEXT,
  ADD COLUMN IF NOT EXISTS business_unit TEXT,
  ADD COLUMN IF NOT EXISTS cost_center TEXT,
  ADD COLUMN IF NOT EXISTS team_name TEXT,
  ADD COLUMN IF NOT EXISTS technical_owner_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS country TEXT,
  ADD COLUMN IF NOT EXISTS state TEXT,
  ADD COLUMN IF NOT EXISTS city TEXT,
  ADD COLUMN IF NOT EXISTS site_unit TEXT,
  ADD COLUMN IF NOT EXISTS building TEXT,
  ADD COLUMN IF NOT EXISTS floor TEXT,
  ADD COLUMN IF NOT EXISTS room TEXT,
  ADD COLUMN IF NOT EXISTS rack_position TEXT,
  ADD COLUMN IF NOT EXISTS environment TEXT NOT NULL DEFAULT 'production'
    CHECK (environment IN ('production', 'staging', 'development', 'test', 'other')),
  ADD COLUMN IF NOT EXISTS criticality TEXT NOT NULL DEFAULT 'medium'
    CHECK (criticality IN ('critical', 'high', 'medium', 'low')),
  ADD COLUMN IF NOT EXISTS operational_priority TEXT DEFAULT 'normal',
  ADD COLUMN IF NOT EXISTS expected_availability TEXT,
  ADD COLUMN IF NOT EXISTS data_classification TEXT DEFAULT 'internal'
    CHECK (data_classification IN ('public', 'internal', 'confidential', 'restricted')),
  ADD COLUMN IF NOT EXISTS security_criticality TEXT DEFAULT 'medium'
    CHECK (security_criticality IN ('critical', 'high', 'medium', 'low')),
  ADD COLUMN IF NOT EXISTS external_network_exposed BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS security_owner_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS security_notes TEXT,
  ADD COLUMN IF NOT EXISTS registration_source TEXT NOT NULL DEFAULT 'manual',
  ADD COLUMN IF NOT EXISTS general_notes TEXT,
  ADD COLUMN IF NOT EXISTS updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS specifications JSONB NOT NULL DEFAULT '{}'::jsonb;

CREATE INDEX IF NOT EXISTS idx_ci_org_environment
  ON public.configuration_items (organization_id, environment);
CREATE INDEX IF NOT EXISTS idx_ci_org_criticality
  ON public.configuration_items (organization_id, criticality);
CREATE INDEX IF NOT EXISTS idx_ci_tags_gin
  ON public.configuration_items USING GIN (tags);

-- 3. Evolução de ci_relationships: 18 tipos semânticos + description + status
ALTER TABLE public.ci_relationships
  DROP CONSTRAINT IF EXISTS ci_relationships_relationship_type_check;

ALTER TABLE public.ci_relationships
  ADD CONSTRAINT ci_relationships_relationship_type_check
  CHECK (
    relationship_type IN (
      'depends_on',
      'used_by',
      'runs_on',
      'hosted_on',
      'connects_to',
      'connected_by',
      'contains',
      'part_of',
      'supports',
      'supported_by',
      'communicates_with',
      'backs_up',
      'backed_up_by',
      'replicates_to',
      'replicated_by',
      'redundant_with',
      'located_in',
      'managed_by',
      'uses_database',
      'hosted_by'
    )
  );

ALTER TABLE public.ci_relationships
  ADD COLUMN IF NOT EXISTS description TEXT,
  ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'active'
    CHECK (status IN ('active', 'inactive'));
