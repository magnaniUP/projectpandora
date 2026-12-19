-- ============================================================================
-- Migration: 0027_help_center.sql
-- Descrição: Central de Ajuda do Pandora Enterprise (Help Center)
--   1. help_categories (globais e específicas por organização)
--   2. help_articles (artigos didáticos globais e por organização, com estrutura padronizada)
--   3. help_article_feedback (avaliações "Sim, resolveu" / "Não resolveu" por organização e usuário)
--   4. RLS Multi-Tenant e controle de acesso para Platform Owner e Admins de Organização
-- ============================================================================

-- 1. Categorias da Central de Ajuda
CREATE TABLE IF NOT EXISTS public.help_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES public.organizations(id) ON DELETE CASCADE,
  slug TEXT NOT NULL,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  icon TEXT NOT NULL DEFAULT 'HelpCircle',
  sort_order INT NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_help_cat_global_slug
  ON public.help_categories (slug)
  WHERE organization_id IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS uq_help_cat_org_slug
  ON public.help_categories (organization_id, slug)
  WHERE organization_id IS NOT NULL;

-- 2. Artigos da Central de Ajuda
CREATE TABLE IF NOT EXISTS public.help_articles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES public.organizations(id) ON DELETE CASCADE,
  category_id UUID REFERENCES public.help_categories(id) ON DELETE SET NULL,
  category_slug TEXT NOT NULL,
  slug TEXT NOT NULL,
  title TEXT NOT NULL,
  quick_answer TEXT NOT NULL,
  purpose TEXT NOT NULL DEFAULT '',
  when_to_use TEXT NOT NULL DEFAULT '',
  prerequisites TEXT NOT NULL DEFAULT '',
  steps JSONB NOT NULL DEFAULT '[]'::jsonb,
  how_to_verify TEXT NOT NULL DEFAULT '',
  common_issues JSONB NOT NULL DEFAULT '[]'::jsonb,
  important_tip TEXT NOT NULL DEFAULT '',
  keywords TEXT[] NOT NULL DEFAULT '{}'::text[],
  related_slugs TEXT[] NOT NULL DEFAULT '{}'::text[],
  scope TEXT NOT NULL DEFAULT 'org_public'
    CHECK (scope IN ('global_public', 'org_public', 'org_internal')),
  status TEXT NOT NULL DEFAULT 'published'
    CHECK (status IN ('draft', 'published', 'archived')),
  sort_order INT NOT NULL DEFAULT 0,
  helpful_count INT NOT NULL DEFAULT 0,
  not_helpful_count INT NOT NULL DEFAULT 0,
  author_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT chk_help_article_scope_org CHECK (
    (organization_id IS NULL AND scope = 'global_public')
    OR (organization_id IS NOT NULL AND scope IN ('org_public', 'org_internal'))
  )
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_help_article_global_slug
  ON public.help_articles (slug)
  WHERE organization_id IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS uq_help_article_org_slug
  ON public.help_articles (organization_id, slug)
  WHERE organization_id IS NOT NULL;

-- 3. Avaliações dos Artigos da Central de Ajuda
CREATE TABLE IF NOT EXISTS public.help_article_feedback (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  article_slug TEXT NOT NULL,
  article_id UUID REFERENCES public.help_articles(id) ON DELETE CASCADE,
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  is_helpful BOOLEAN NOT NULL,
  comment TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_help_feedback_user UNIQUE (article_slug, organization_id, user_id)
);

-- Triggers de updated_at
DROP TRIGGER IF EXISTS trg_help_categories_updated_at ON public.help_categories;
CREATE TRIGGER trg_help_categories_updated_at
  BEFORE UPDATE ON public.help_categories
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_help_articles_updated_at ON public.help_articles;
CREATE TRIGGER trg_help_articles_updated_at
  BEFORE UPDATE ON public.help_articles
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_help_feedback_updated_at ON public.help_article_feedback;
CREATE TRIGGER trg_help_feedback_updated_at
  BEFORE UPDATE ON public.help_article_feedback
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- Índices
CREATE INDEX IF NOT EXISTS idx_help_articles_cat_status
  ON public.help_articles (category_slug, status, sort_order);
CREATE INDEX IF NOT EXISTS idx_help_articles_org_status
  ON public.help_articles (organization_id, status, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_help_feedback_org_slug
  ON public.help_article_feedback (organization_id, article_slug);

-- RLS e Grants
ALTER TABLE public.help_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.help_articles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.help_article_feedback ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.help_categories TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.help_articles TO authenticated;
GRANT SELECT, INSERT, UPDATE ON TABLE public.help_article_feedback TO authenticated;

GRANT ALL ON TABLE public.help_categories TO service_role;
GRANT ALL ON TABLE public.help_articles TO service_role;
GRANT ALL ON TABLE public.help_article_feedback TO service_role;

-- Policies: help_categories
DROP POLICY IF EXISTS "help_categories_select" ON public.help_categories;
CREATE POLICY "help_categories_select" ON public.help_categories
  FOR SELECT TO authenticated
  USING (
    organization_id IS NULL
    OR public.is_organization_member(organization_id)
  );

DROP POLICY IF EXISTS "help_categories_write_global" ON public.help_categories;
CREATE POLICY "help_categories_write_global" ON public.help_categories
  FOR ALL TO authenticated
  USING (
    organization_id IS NULL
    AND EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid()
        AND (p.is_platform_admin = true OR p.global_role = 'platform_owner')
    )
  )
  WITH CHECK (
    organization_id IS NULL
    AND EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid()
        AND (p.is_platform_admin = true OR p.global_role = 'platform_owner')
    )
  );

DROP POLICY IF EXISTS "help_categories_write_org" ON public.help_categories;
CREATE POLICY "help_categories_write_org" ON public.help_categories
  FOR ALL TO authenticated
  USING (
    organization_id IS NOT NULL
    AND public.has_organization_role(organization_id, ARRAY['owner', 'admin', 'manager'])
  )
  WITH CHECK (
    organization_id IS NOT NULL
    AND public.has_organization_role(organization_id, ARRAY['owner', 'admin', 'manager'])
  );

-- Policies: help_articles
DROP POLICY IF EXISTS "help_articles_select" ON public.help_articles;
CREATE POLICY "help_articles_select" ON public.help_articles
  FOR SELECT TO authenticated
  USING (
    (
      organization_id IS NULL
      AND scope = 'global_public'
      AND (
        status = 'published'
        OR EXISTS (
          SELECT 1 FROM public.profiles p
          WHERE p.id = auth.uid()
            AND (p.is_platform_admin = true OR p.global_role = 'platform_owner')
        )
      )
    )
    OR (
      organization_id IS NOT NULL
      AND public.is_organization_member(organization_id)
      AND (
        (status = 'published' AND scope = 'org_public')
        OR (
          status = 'published'
          AND scope = 'org_internal'
          AND public.has_organization_role(organization_id, ARRAY['owner', 'admin', 'manager', 'technician', 'analyst'])
        )
        OR public.has_organization_role(organization_id, ARRAY['owner', 'admin', 'manager'])
      )
    )
  );

DROP POLICY IF EXISTS "help_articles_write_global" ON public.help_articles;
CREATE POLICY "help_articles_write_global" ON public.help_articles
  FOR ALL TO authenticated
  USING (
    organization_id IS NULL
    AND EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid()
        AND (p.is_platform_admin = true OR p.global_role = 'platform_owner')
    )
  )
  WITH CHECK (
    organization_id IS NULL
    AND EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid()
        AND (p.is_platform_admin = true OR p.global_role = 'platform_owner')
    )
  );

DROP POLICY IF EXISTS "help_articles_write_org" ON public.help_articles;
CREATE POLICY "help_articles_write_org" ON public.help_articles
  FOR ALL TO authenticated
  USING (
    organization_id IS NOT NULL
    AND public.has_organization_role(organization_id, ARRAY['owner', 'admin', 'manager'])
  )
  WITH CHECK (
    organization_id IS NOT NULL
    AND public.has_organization_role(organization_id, ARRAY['owner', 'admin', 'manager'])
  );

-- Policies: help_article_feedback
DROP POLICY IF EXISTS "help_feedback_select" ON public.help_article_feedback;
CREATE POLICY "help_feedback_select" ON public.help_article_feedback
  FOR SELECT TO authenticated
  USING (
    public.is_organization_member(organization_id)
    AND (
      user_id = auth.uid()
      OR public.has_organization_role(organization_id, ARRAY['owner', 'admin', 'manager'])
    )
  );

DROP POLICY IF EXISTS "help_feedback_write" ON public.help_article_feedback;
CREATE POLICY "help_feedback_write" ON public.help_article_feedback
  FOR ALL TO authenticated
  USING (
    user_id = auth.uid()
    AND public.is_organization_member(organization_id)
  )
  WITH CHECK (
    user_id = auth.uid()
    AND public.is_organization_member(organization_id)
  );
