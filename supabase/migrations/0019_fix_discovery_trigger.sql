-- ============================================================================
-- Migration: 0019_fix_discovery_trigger.sql
-- Descrição: Corrige avaliação de NEW.configuration_id em enforce_discovery_same_org()
--   Em PL/pgSQL, "IF TG_TABLE_NAME = 'discovery_jobs' AND NEW.configuration_id IS NOT NULL"
--   tenta resolver NEW.configuration_id mesmo quando o trigger dispara em
--   discovery_results ou discovery_findings (que não possuem essa coluna).
-- ============================================================================

CREATE OR REPLACE FUNCTION public.enforce_discovery_same_org()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_org UUID;
BEGIN
  IF TG_TABLE_NAME = 'discovery_jobs' THEN
    IF NEW.configuration_id IS NOT NULL THEN
      SELECT organization_id INTO v_org
      FROM public.discovery_configurations
      WHERE id = NEW.configuration_id;

      IF v_org IS NULL OR v_org <> NEW.organization_id THEN
        RAISE EXCEPTION 'Configuração de Discovery pertence a outra organização.';
      END IF;
    END IF;
  END IF;

  IF TG_TABLE_NAME = 'discovery_results' THEN
    SELECT organization_id INTO v_org
    FROM public.discovery_jobs
    WHERE id = NEW.job_id;

    IF v_org IS NULL OR v_org <> NEW.organization_id THEN
      RAISE EXCEPTION 'Tarefa de Discovery pertence a outra organização.';
    END IF;

    IF NEW.matched_ci_id IS NOT NULL THEN
      SELECT organization_id INTO v_org
      FROM public.configuration_items
      WHERE id = NEW.matched_ci_id;

      IF v_org IS NULL OR v_org <> NEW.organization_id THEN
        RAISE EXCEPTION 'CI vinculado pertence a outra organização.';
      END IF;
    END IF;

    IF NEW.matched_asset_id IS NOT NULL THEN
      SELECT organization_id INTO v_org
      FROM public.assets
      WHERE id = NEW.matched_asset_id;

      IF v_org IS NULL OR v_org <> NEW.organization_id THEN
        RAISE EXCEPTION 'Ativo vinculado pertence a outra organização.';
      END IF;
    END IF;
  END IF;

  IF TG_TABLE_NAME = 'discovery_findings' THEN
    SELECT organization_id INTO v_org
    FROM public.discovery_jobs
    WHERE id = NEW.job_id;

    IF v_org IS NULL OR v_org <> NEW.organization_id THEN
      RAISE EXCEPTION 'Tarefa de Discovery pertence a outra organização.';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;
