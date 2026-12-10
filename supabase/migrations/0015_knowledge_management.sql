-- ============================================================================
-- Migration: 0015_knowledge_management.sql
-- Descrição: Etapa 14 — Knowledge Management (Base de Conhecimento)
--   1. knowledge_categories (hierárquicas, configuráveis, revisão periódica)
--   2. knowledge_articles (fluxo de publicação, controle de acesso, vigência)
--   3. knowledge_article_versions (histórico imutável de versões)
--   4. knowledge_reviews (decisões de revisão/aprovação/publicação)
--   5. knowledge_relationships (vínculos com Incident, Problem, Change, CMDB, ITAM, SAM)
--   6. knowledge_feedback, knowledge_favorites, knowledge_views
-- ============================================================================

-- 1. Categorias Hierárquicas
CREATE TABLE IF NOT EXISTS public.knowledge_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES public.organizations(id) ON DELETE CASCADE,
  parent_id UUID REFERENCES public.knowledge_categories(id) ON DELETE SET NULL,
  slug TEXT NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  owner_user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  review_period_days INT NOT NULL DEFAULT 180,
  is_active BOOLEAN NOT NULL DEFAULT true,
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_kb_cat_global_slug
  ON public.knowledge_categories (slug)
  WHERE organization_id IS NULL;

INSERT INTO public.knowledge_categories (organization_id, slug, name, review_period_days, sort_order)
VALUES
  (NULL, 'hardware', 'Hardware', 365, 10),
  (NULL, 'software', 'Software', 180, 20),
  (NULL, 'systems', 'Sistemas', 180, 30),
  (NULL, 'network', 'Redes', 180, 40),
  (NULL, 'security', 'Segurança', 90, 50),
  (NULL, 'servers', 'Servidores', 180, 60),
  (NULL, 'database', 'Banco de Dados', 180, 70),
  (NULL, 'cloud', 'Cloud', 120, 80),
  (NULL, 'applications', 'Aplicações', 180, 90),
  (NULL, 'access_auth', 'Acesso e Autenticação', 90, 100),
  (NULL, 'procedures', 'Procedimentos Operacionais', 180, 110),
  (NULL, 'policies', 'Políticas Corporativas', 365, 120),
  (NULL, 'it_services', 'Serviços de TI', 180, 130)
ON CONFLICT DO NOTHING;

-- 2. Artigos da Base de Conhecimento
CREATE TABLE IF NOT EXISTS public.knowledge_articles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  article_number TEXT NOT NULL,
  title TEXT NOT NULL,
  summary TEXT NOT NULL,
  content TEXT NOT NULL,
  article_type TEXT NOT NULL DEFAULT 'how_to'
    CHECK (article_type IN (
      'how_to',
      'troubleshooting',
      'faq',
      'technical_doc',
      'known_error',
      'workaround',
      'policy',
      'procedure',
      'reference'
    )),
  category_id UUID REFERENCES public.knowledge_categories(id) ON DELETE SET NULL,
  category_name TEXT NOT NULL DEFAULT 'Procedimentos Operacionais',
  subcategory TEXT,
  tags TEXT[] NOT NULL DEFAULT '{}'::text[],
  keywords TEXT[] NOT NULL DEFAULT '{}'::text[],
  target_audience TEXT DEFAULT 'Equipe de TI e Usuários',
  access_level TEXT NOT NULL DEFAULT 'org_public'
    CHECK (access_level IN ('org_public', 'restricted_roles', 'internal_only')),
  allowed_roles TEXT[] NOT NULL DEFAULT ARRAY['owner', 'admin', 'manager', 'technician', 'analyst']::text[],
  affected_service TEXT,
  ci_id UUID REFERENCES public.configuration_items(id) ON DELETE SET NULL,
  asset_id UUID REFERENCES public.assets(id) ON DELETE SET NULL,
  software_product_id UUID REFERENCES public.software_products(id) ON DELETE SET NULL,

  status TEXT NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft', 'in_review', 'pending_approval', 'approved', 'published', 'rejected', 'archived', 'expired')),
  current_version INT NOT NULL DEFAULT 1,
  author_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  reviewer_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  approver_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  review_owner_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,

  published_at TIMESTAMPTZ,
  last_reviewed_at TIMESTAMPTZ,
  next_review_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ,

  views_count INT NOT NULL DEFAULT 0,
  helpful_count INT NOT NULL DEFAULT 0,
  not_helpful_count INT NOT NULL DEFAULT 0,

  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_kb_article_org_number UNIQUE (organization_id, article_number)
);

-- 3. Versões dos Artigos
CREATE TABLE IF NOT EXISTS public.knowledge_article_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  article_id UUID NOT NULL REFERENCES public.knowledge_articles(id) ON DELETE CASCADE,
  version_number INT NOT NULL,
  title TEXT NOT NULL,
  summary TEXT NOT NULL,
  content TEXT NOT NULL,
  change_reason TEXT,
  review_status TEXT NOT NULL DEFAULT 'draft',
  author_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_kb_article_version UNIQUE (article_id, version_number)
);

-- 4. Histórico de Revisões e Aprovações
CREATE TABLE IF NOT EXISTS public.knowledge_reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  article_id UUID NOT NULL REFERENCES public.knowledge_articles(id) ON DELETE CASCADE,
  version_number INT NOT NULL,
  action TEXT NOT NULL
    CHECK (action IN ('submitted', 'approved', 'rejected', 'changes_requested', 'published', 'archived')),
  comments TEXT,
  actor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 5. Relacionamentos com Incident, Problem, Change, CMDB, ITAM, SAM
CREATE TABLE IF NOT EXISTS public.knowledge_relationships (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  article_id UUID NOT NULL REFERENCES public.knowledge_articles(id) ON DELETE CASCADE,
  entity_type TEXT NOT NULL
    CHECK (entity_type IN ('incident', 'problem', 'change', 'ci', 'asset', 'software')),
  entity_id UUID NOT NULL,
  notes TEXT,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_kb_rel UNIQUE (organization_id, article_id, entity_type, entity_id)
);

-- 6. Avaliações (Feedback)
CREATE TABLE IF NOT EXISTS public.knowledge_feedback (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  article_id UUID NOT NULL REFERENCES public.knowledge_articles(id) ON DELETE CASCADE,
  version_number INT NOT NULL DEFAULT 1,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  is_helpful BOOLEAN NOT NULL,
  comment TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_kb_feedback_user_ver UNIQUE (organization_id, article_id, version_number, user_id)
);

-- 7. Favoritos e Visualizações
CREATE TABLE IF NOT EXISTS public.knowledge_favorites (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  article_id UUID NOT NULL REFERENCES public.knowledge_articles(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_kb_fav_user UNIQUE (organization_id, article_id, user_id)
);

CREATE TABLE IF NOT EXISTS public.knowledge_views (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  article_id UUID NOT NULL REFERENCES public.knowledge_articles(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  viewed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Triggers
DROP TRIGGER IF EXISTS trg_kb_articles_updated_at ON public.knowledge_articles;
CREATE TRIGGER trg_kb_articles_updated_at
  BEFORE UPDATE ON public.knowledge_articles
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_kb_feedback_updated_at ON public.knowledge_feedback;
CREATE TRIGGER trg_kb_feedback_updated_at
  BEFORE UPDATE ON public.knowledge_feedback
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- Índices
CREATE INDEX IF NOT EXISTS idx_kb_articles_org_status
  ON public.knowledge_articles (organization_id, status, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_kb_articles_org_cat
  ON public.knowledge_articles (organization_id, category_id);
CREATE INDEX IF NOT EXISTS idx_kb_versions_art
  ON public.knowledge_article_versions (article_id, version_number DESC);
CREATE INDEX IF NOT EXISTS idx_kb_rel_entity
  ON public.knowledge_relationships (organization_id, entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_kb_views_user
  ON public.knowledge_views (organization_id, user_id, viewed_at DESC);

-- RLS e Grants
ALTER TABLE public.knowledge_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.knowledge_articles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.knowledge_article_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.knowledge_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.knowledge_relationships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.knowledge_feedback ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.knowledge_favorites ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.knowledge_views ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.knowledge_categories TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.knowledge_articles TO authenticated;
GRANT SELECT, INSERT ON TABLE public.knowledge_article_versions TO authenticated;
GRANT SELECT, INSERT ON TABLE public.knowledge_reviews TO authenticated;
GRANT SELECT, INSERT, DELETE ON TABLE public.knowledge_relationships TO authenticated;
GRANT SELECT, INSERT, UPDATE ON TABLE public.knowledge_feedback TO authenticated;
GRANT SELECT, INSERT, DELETE ON TABLE public.knowledge_favorites TO authenticated;
GRANT SELECT, INSERT ON TABLE public.knowledge_views TO authenticated;

GRANT ALL ON TABLE public.knowledge_categories TO service_role;
GRANT ALL ON TABLE public.knowledge_articles TO service_role;
GRANT ALL ON TABLE public.knowledge_article_versions TO service_role;
GRANT ALL ON TABLE public.knowledge_reviews TO service_role;
GRANT ALL ON TABLE public.knowledge_relationships TO service_role;
GRANT ALL ON TABLE public.knowledge_feedback TO service_role;
GRANT ALL ON TABLE public.knowledge_favorites TO service_role;
GRANT ALL ON TABLE public.knowledge_views TO service_role;

-- Policies Multi-Tenant
DROP POLICY IF EXISTS "kb_categories_select" ON public.knowledge_categories;
CREATE POLICY "kb_categories_select" ON public.knowledge_categories
  FOR SELECT TO authenticated
  USING (organization_id IS NULL OR public.is_organization_member(organization_id));

DROP POLICY IF EXISTS "kb_categories_write" ON public.knowledge_categories;
CREATE POLICY "kb_categories_write" ON public.knowledge_categories
  FOR ALL TO authenticated
  USING (organization_id IS NOT NULL AND public.has_organization_role(organization_id, ARRAY['owner', 'admin', 'manager']))
  WITH CHECK (organization_id IS NOT NULL AND public.has_organization_role(organization_id, ARRAY['owner', 'admin', 'manager']));

-- Visibilidade de artigos respeitando access_level e rascunhos/internos
DROP POLICY IF EXISTS "kb_articles_select" ON public.knowledge_articles;
CREATE POLICY "kb_articles_select" ON public.knowledge_articles
  FOR SELECT TO authenticated
  USING (
    public.is_organization_member(organization_id)
    AND (
      (status = 'published' AND access_level = 'org_public')
      OR public.has_organization_role(organization_id, ARRAY['owner', 'admin', 'manager', 'technician', 'analyst'])
    )
  );

DROP POLICY IF EXISTS "kb_articles_write" ON public.knowledge_articles;
CREATE POLICY "kb_articles_write" ON public.knowledge_articles
  FOR ALL TO authenticated
  USING (public.has_organization_role(organization_id, ARRAY['owner', 'admin', 'manager', 'technician', 'analyst']))
  WITH CHECK (public.has_organization_role(organization_id, ARRAY['owner', 'admin', 'manager', 'technician', 'analyst']));

DROP POLICY IF EXISTS "kb_versions_select" ON public.knowledge_article_versions;
CREATE POLICY "kb_versions_select" ON public.knowledge_article_versions
  FOR SELECT TO authenticated
  USING (public.is_organization_member(organization_id));

DROP POLICY IF EXISTS "kb_versions_insert" ON public.knowledge_article_versions;
CREATE POLICY "kb_versions_insert" ON public.knowledge_article_versions
  FOR INSERT TO authenticated
  WITH CHECK (public.has_organization_role(organization_id, ARRAY['owner', 'admin', 'manager', 'technician', 'analyst']));

DROP POLICY IF EXISTS "kb_reviews_select" ON public.knowledge_reviews;
CREATE POLICY "kb_reviews_select" ON public.knowledge_reviews
  FOR SELECT TO authenticated
  USING (public.is_organization_member(organization_id));

DROP POLICY IF EXISTS "kb_reviews_insert" ON public.knowledge_reviews;
CREATE POLICY "kb_reviews_insert" ON public.knowledge_reviews
  FOR INSERT TO authenticated
  WITH CHECK (public.has_organization_role(organization_id, ARRAY['owner', 'admin', 'manager', 'technician', 'analyst']));

DROP POLICY IF EXISTS "kb_relationships_select" ON public.knowledge_relationships;
CREATE POLICY "kb_relationships_select" ON public.knowledge_relationships
  FOR SELECT TO authenticated
  USING (public.is_organization_member(organization_id));

DROP POLICY IF EXISTS "kb_relationships_write" ON public.knowledge_relationships;
CREATE POLICY "kb_relationships_write" ON public.knowledge_relationships
  FOR ALL TO authenticated
  USING (public.has_organization_role(organization_id, ARRAY['owner', 'admin', 'manager', 'technician', 'analyst']))
  WITH CHECK (public.has_organization_role(organization_id, ARRAY['owner', 'admin', 'manager', 'technician', 'analyst']));

DROP POLICY IF EXISTS "kb_feedback_select" ON public.knowledge_feedback;
CREATE POLICY "kb_feedback_select" ON public.knowledge_feedback
  FOR SELECT TO authenticated
  USING (public.is_organization_member(organization_id));

DROP POLICY IF EXISTS "kb_feedback_write" ON public.knowledge_feedback;
CREATE POLICY "kb_feedback_write" ON public.knowledge_feedback
  FOR ALL TO authenticated
  USING (user_id = auth.uid() AND public.is_organization_member(organization_id))
  WITH CHECK (user_id = auth.uid() AND public.is_organization_member(organization_id));

DROP POLICY IF EXISTS "kb_favorites_select" ON public.knowledge_favorites;
CREATE POLICY "kb_favorites_select" ON public.knowledge_favorites
  FOR SELECT TO authenticated
  USING (user_id = auth.uid() AND public.is_organization_member(organization_id));

DROP POLICY IF EXISTS "kb_favorites_write" ON public.knowledge_favorites;
CREATE POLICY "kb_favorites_write" ON public.knowledge_favorites
  FOR ALL TO authenticated
  USING (user_id = auth.uid() AND public.is_organization_member(organization_id))
  WITH CHECK (user_id = auth.uid() AND public.is_organization_member(organization_id));

-- Histórico individual visível apenas ao próprio usuário ou administradores
DROP POLICY IF EXISTS "kb_views_select" ON public.knowledge_views;
CREATE POLICY "kb_views_select" ON public.knowledge_views
  FOR SELECT TO authenticated
  USING (
    public.is_organization_member(organization_id)
    AND (
      user_id = auth.uid()
      OR public.has_organization_role(organization_id, ARRAY['owner', 'admin'])
    )
  );

DROP POLICY IF EXISTS "kb_views_insert" ON public.knowledge_views;
CREATE POLICY "kb_views_insert" ON public.knowledge_views
  FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid() AND public.is_organization_member(organization_id));
