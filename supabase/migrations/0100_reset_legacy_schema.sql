-- ============================================================================
-- Migration: 0100_reset_legacy_schema.sql
-- Descrição: Etapa 2 — Limpeza completa das estruturas legadas do CMDB no schema public.
--            Preserva auth.users (incluindo o Platform Owner existente).
-- ============================================================================

BEGIN;

-- 1. Remover trigger legado em auth.users
DROP TRIGGER IF EXISTS trg_on_auth_user_created ON auth.users;

-- 2. Remover todas as tabelas legadas do schema public (CASCADE remove políticas RLS,
--    triggers, índices, constraints e views dependentes)
DROP TABLE IF EXISTS
  public.help_article_feedback,
  public.help_articles,
  public.help_categories,
  public.ai_message_feedback,
  public.ai_governance_alerts,
  public.ai_pending_operations,
  public.ai_messages,
  public.ai_conversations,
  public.ai_authorized_users,
  public.ai_usage_records,
  public.ai_usage_limits,
  public.ai_pricing_rates,
  public.ai_provider_health,
  public.ai_provider_credentials,
  public.ai_provider_settings,
  public.organization_webhook_deliveries,
  public.organization_webhooks,
  public.organization_api_keys,
  public.notification_preferences,
  public.sla_calendars,
  public.platform_settings,
  public.agent_nonces,
  public.endpoint_agents,
  public.agent_activation_tokens,
  public.service_catalog_history,
  public.service_offerings,
  public.service_catalog_items,
  public.service_categories,
  public.report_execution_history,
  public.report_schedules,
  public.report_configurations,
  public.knowledge_views,
  public.knowledge_favorites,
  public.knowledge_feedback,
  public.knowledge_relationships,
  public.knowledge_reviews,
  public.knowledge_article_versions,
  public.knowledge_articles,
  public.knowledge_categories,
  public.change_activities,
  public.change_pir_records,
  public.change_problems,
  public.change_incidents,
  public.change_cis,
  public.change_cab_meetings,
  public.change_approvals,
  public.change_rollback_plans,
  public.change_tasks,
  public.change_risk_assessments,
  public.changes,
  public.change_maintenance_windows,
  public.change_templates,
  public.change_categories,
  public.problem_activities,
  public.problem_actions,
  public.known_errors,
  public.problem_rca_items,
  public.problem_rca_records,
  public.problem_cis,
  public.problem_incidents,
  public.problems,
  public.problem_categories,
  public.incident_relationships,
  public.incident_assignments,
  public.incident_activities,
  public.incidents,
  public.incident_sla_policies,
  public.incident_priority_matrix,
  public.incident_categories,
  public.discovery_credentials,
  public.discovery_findings,
  public.discovery_results,
  public.discovery_jobs,
  public.discovery_configurations,
  public.saas_subscriptions,
  public.software_license_assignments,
  public.software_installations,
  public.software_licenses,
  public.software_products,
  public.asset_maintenances,
  public.asset_movements,
  public.assets,
  public.asset_suppliers,
  public.asset_categories,
  public.ci_relationships,
  public.configuration_items,
  public.ci_types,
  public.organization_invitations,
  public.audit_logs,
  public.organization_settings,
  public.organization_members,
  public.profiles,
  public.organizations
CASCADE;

-- 3. Remover funções SQL legadas do schema public
DROP FUNCTION IF EXISTS public.is_organization_member(UUID) CASCADE;
DROP FUNCTION IF EXISTS public.has_organization_role(UUID, TEXT[]) CASCADE;
DROP FUNCTION IF EXISTS public.shares_organization_with(UUID) CASCADE;
DROP FUNCTION IF EXISTS public.set_updated_at() CASCADE;
DROP FUNCTION IF EXISTS public.prevent_member_privilege_escalation() CASCADE;
DROP FUNCTION IF EXISTS public.handle_auth_user_created() CASCADE;
DROP FUNCTION IF EXISTS public.accept_organization_invitation(TEXT) CASCADE;
DROP FUNCTION IF EXISTS public.prevent_last_owner_removal() CASCADE;
DROP FUNCTION IF EXISTS public.create_organization_with_owner(
  TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT
) CASCADE;
DROP FUNCTION IF EXISTS public.enforce_asset_ci_same_org() CASCADE;
DROP FUNCTION IF EXISTS public.enforce_sam_installation_same_org() CASCADE;
DROP FUNCTION IF EXISTS public.enforce_license_assignment_limit() CASCADE;
DROP FUNCTION IF EXISTS public.enforce_discovery_same_org() CASCADE;
DROP FUNCTION IF EXISTS public.enforce_incident_same_org() CASCADE;
DROP FUNCTION IF EXISTS public.enforce_problem_same_org() CASCADE;
DROP FUNCTION IF EXISTS public.enforce_change_same_org() CASCADE;
DROP FUNCTION IF EXISTS public.is_platform_admin() CASCADE;
DROP FUNCTION IF EXISTS public.reserve_ai_usage_quota(UUID, UUID, TEXT, INT, NUMERIC) CASCADE;
DROP FUNCTION IF EXISTS public.enforce_ai_message_same_org() CASCADE;
DROP FUNCTION IF EXISTS public.claim_ai_pending_operation(UUID, UUID) CASCADE;
DROP FUNCTION IF EXISTS public.protect_platform_owner_changes() CASCADE;
DROP FUNCTION IF EXISTS public.claim_platform_initialization(UUID) CASCADE;

COMMIT;
