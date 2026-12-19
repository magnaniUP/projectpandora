export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type OrganizationStatus = "active" | "suspended" | "inactive";
export type ProfileStatus = "active" | "invited" | "inactive";
export type OrganizationRole =
  | "owner"
  | "admin"
  | "manager"
  | "technician"
  | "analyst"
  | "viewer";
export type MemberStatus = "active" | "invited" | "suspended";
export type InvitationStatus = "pending" | "accepted" | "expired" | "revoked";
export type CiOperationalStatus =
  | "operational"
  | "degraded"
  | "maintenance"
  | "offline";
export type CiLifecycleStatus =
  | "planned"
  | "active"
  | "inactive"
  | "retired"
  | "archived";
export type CiRelationshipType =
  | "depends_on"
  | "used_by"
  | "runs_on"
  | "hosted_on"
  | "connects_to"
  | "connected_by"
  | "contains"
  | "part_of"
  | "supports"
  | "supported_by"
  | "communicates_with"
  | "backs_up"
  | "backed_up_by"
  | "replicates_to"
  | "replicated_by"
  | "redundant_with"
  | "located_in"
  | "managed_by"
  | "uses_database"
  | "hosted_by";
export type CiEnvironment = "production" | "staging" | "development" | "test" | "other";
export type CiCriticality = "critical" | "high" | "medium" | "low";
export type CiDataClassification = "public" | "internal" | "confidential" | "restricted";
export type DiscoveryMethod =
  | "external_import"
  | "local_runtime_inspection"
  | "endpoint_agent"
  | "ip_address"
  | "ip_range"
  | "subnet"
  | "server_scan"
  | "vm_scan"
  | "network_device_scan"
  | "workstation_scan"
  | "printer_scan"
  | "infrastructure_scan"
  | "connector_api";
export type DiscoveryConnectorType =
  | "none"
  | "csv_json_import"
  | "local_host_runtime"
  | "agent"
  | "snmp"
  | "ssh"
  | "wmi"
  | "winrm"
  | "virtualization_api"
  | "cloud_api"
  | "external_inventory_api";
export type DiscoveryJobStatus =
  | "draft"
  | "scheduled"
  | "pending"
  | "running"
  | "completed"
  | "completed_with_warnings"
  | "failed"
  | "cancelled";
export type DiscoveryExecutionMode =
  | "manual"
  | "import"
  | "local_runtime"
  | "endpoint_agent"
  | "connector_blocked";
export type DiscoveryScheduleFrequency =
  | "manual_only"
  | "once"
  | "daily"
  | "weekly"
  | "monthly"
  | "custom";
export type DiscoveryResultMatchStatus =
  | "new_device"
  | "matched_ci"
  | "possible_duplicate"
  | "conflict"
  | "error";
export type DiscoveryApprovalStatus =
  | "pending"
  | "approved_create_ci"
  | "approved_update_ci"
  | "rejected"
  | "auto_updated"
  | "not_required";
export type DiscoveryFindingType =
  | "new_ci_candidate"
  | "ci_updated"
  | "possible_duplicate"
  | "ci_field_conflict"
  | "itam_divergence"
  | "itam_unmatched_asset"
  | "sam_software_detected"
  | "sam_version_changed"
  | "sam_software_removed"
  | "execution_error"
  | "stale_inventory";
export type DiscoverySourceReliability =
  | "verified_runtime"
  | "imported_inventory"
  | "manual_entry"
  | "connector_payload";
export type IncidentImpact = "high" | "medium" | "low";
export type IncidentUrgency = "high" | "medium" | "low";
export type IncidentPriority = "P1" | "P2" | "P3" | "P4";
export type IncidentStatus =
  | "new"
  | "open"
  | "assigned"
  | "in_progress"
  | "pending"
  | "on_hold"
  | "resolved"
  | "closed"
  | "cancelled";
export type IncidentChannel =
  | "portal"
  | "email"
  | "phone"
  | "chat"
  | "monitoring"
  | "internal";
export type IncidentOrigin =
  | "user"
  | "monitoring"
  | "discovery"
  | "support"
  | "security"
  | "other";
export type IncidentType =
  | "failure"
  | "degradation"
  | "interruption"
  | "access_issue"
  | "security_alert"
  | "other";
export type IncidentSlaStatus =
  | "within_sla"
  | "at_risk"
  | "breached"
  | "paused"
  | "completed";
export type IncidentActivityType =
  | "public_comment"
  | "internal_note"
  | "technical_note"
  | "status_change"
  | "assignment_change"
  | "priority_change"
  | "sla_event"
  | "resolution";
export type IncidentRelationshipType =
  | "related_to"
  | "duplicate_of"
  | "parent_of"
  | "child_of"
  | "recurring_with";
export type ProblemType = "reactive" | "proactive" | "recurring";
export type ProblemOrigin =
  | "incident"
  | "proactive_analysis"
  | "monitoring"
  | "discovery"
  | "audit"
  | "other";
export type ProblemStatus =
  | "new"
  | "assessment"
  | "investigation"
  | "root_cause_identified"
  | "known_error"
  | "workaround_available"
  | "resolution_in_progress"
  | "resolved"
  | "closed"
  | "cancelled";
export type RootCauseStatus = "unknown" | "probable" | "confirmed";
export type RcaMethod = "5_whys" | "ishikawa" | "timeline" | "related_events";
export type KnownErrorStatus = "draft" | "published" | "inactive";
export type ProblemActionStatus =
  | "pending"
  | "in_progress"
  | "completed"
  | "cancelled"
  | "blocked";
export type ProblemActivityType =
  | "internal_note"
  | "technical_note"
  | "investigation_update"
  | "evidence"
  | "status_change"
  | "priority_change"
  | "assignment_change"
  | "action_update";
export type ChangeType = "standard" | "normal" | "emergency";
export type ChangeRiskLevel = "low" | "medium" | "high" | "critical";
export type ChangeStatus =
  | "draft"
  | "submitted"
  | "assessment"
  | "awaiting_approval"
  | "approved"
  | "scheduled"
  | "in_progress"
  | "on_hold"
  | "implemented"
  | "under_review"
  | "completed"
  | "rejected"
  | "cancelled"
  | "failed";
export type ChangeTaskStatus =
  | "pending"
  | "in_progress"
  | "completed"
  | "blocked"
  | "cancelled";
export type ChangeApproverRole =
  | "manager"
  | "technical_owner"
  | "service_owner"
  | "security"
  | "change_manager"
  | "cab";
export type ChangeApprovalDecision =
  | "pending"
  | "approved"
  | "rejected"
  | "changes_requested";
export type ChangePirOutcome =
  | "successful"
  | "successful_with_issues"
  | "failed"
  | "rolled_back";
export type KnowledgeArticleType =
  | "how_to"
  | "troubleshooting"
  | "faq"
  | "technical_doc"
  | "known_error"
  | "workaround"
  | "policy"
  | "procedure"
  | "reference";
export type KnowledgeAccessLevel =
  | "org_public"
  | "restricted_roles"
  | "internal_only";
export type KnowledgeArticleStatus =
  | "draft"
  | "in_review"
  | "pending_approval"
  | "approved"
  | "published"
  | "rejected"
  | "archived"
  | "expired";
export type KnowledgeReviewAction =
  | "submitted"
  | "approved"
  | "rejected"
  | "changes_requested"
  | "published"
  | "archived";
export type KnowledgeRelationEntityType =
  | "incident"
  | "problem"
  | "change"
  | "ci"
  | "asset"
  | "software";
export type ReportSourceModule =
  | "cmdb"
  | "assets"
  | "sam"
  | "discovery"
  | "incidents"
  | "problems"
  | "changes"
  | "knowledge";
export type ReportVisualization = "table" | "kpi" | "bar" | "line" | "pie";
export type ReportScheduleFrequency = "daily" | "weekly" | "monthly" | "custom";
export type ServiceScope = "internal" | "corporate" | "shared";
export type ServiceCatalogStatus =
  | "draft"
  | "in_review"
  | "approved"
  | "published"
  | "suspended"
  | "discontinued";
export type ServiceOfferingStatus =
  | "draft"
  | "published"
  | "suspended"
  | "discontinued";
export type EndpointAgentStatus =
  | "pending_activation"
  | "active"
  | "connected"
  | "offline"
  | "error"
  | "disabled"
  | "revoked";
export type AssetLifecycleStatus =
  | "requested"
  | "in_approval"
  | "awaiting_purchase"
  | "purchased"
  | "received"
  | "in_preparation"
  | "available"
  | "in_use"
  | "in_maintenance"
  | "in_stock"
  | "in_transfer"
  | "returned"
  | "awaiting_disposal"
  | "disposed"
  | "written_off";
export type AssetPatrimonialStatus = "active" | "inactive" | "written_off" | "disposed";
export type AssetUsageStatus =
  | "available"
  | "in_use"
  | "maintenance"
  | "reserved"
  | "returned"
  | "disposed";
export type AssetMovementType =
  | "assignment"
  | "user_transfer"
  | "department_transfer"
  | "unit_transfer"
  | "location_change"
  | "delivery"
  | "return"
  | "lifecycle_change";
export type AssetMaintenanceType = "preventive" | "corrective";
export type AssetMaintenanceStatus = "open" | "in_progress" | "completed" | "cancelled";
export type SoftwareCategory =
  | "corporate"
  | "productivity"
  | "operating_system"
  | "database"
  | "enterprise_app"
  | "security"
  | "development"
  | "infrastructure"
  | "communication"
  | "admin_tool"
  | "saas"
  | "other";
export type SoftwareLicenseModality =
  | "perpetual"
  | "subscription"
  | "per_user"
  | "per_device"
  | "per_install"
  | "per_core"
  | "per_processor"
  | "concurrent"
  | "volume"
  | "site"
  | "enterprise_agreement"
  | "other";
export type SoftwareLicenseStatus =
  | "active"
  | "expiring"
  | "expired"
  | "cancelled"
  | "suspended";
export type SoftwareInstallationSource =
  | "confirmed"
  | "manual"
  | "imported"
  | "estimated";
export type SoftwareInstallationStatus =
  | "active"
  | "inactive"
  | "uninstalled"
  | "pending_validation";
export type LicenseRecipientType =
  | "user"
  | "device"
  | "ci"
  | "server"
  | "environment"
  | "group";
export type SaasSubscriptionStatus =
  | "active"
  | "trial"
  | "suspended"
  | "cancelled";

export interface Database {
  public: {
    Tables: {
      organizations: {
        Row: {
          id: string;
          name: string;
          slug: string;
          legal_name: string | null;
          tax_id: string | null;
          email: string | null;
          phone: string | null;
          website: string | null;
          logo_url: string | null;
          address: string | null;
          city: string | null;
          state: string | null;
          country: string | null;
          status: OrganizationStatus;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          slug: string;
          legal_name?: string | null;
          tax_id?: string | null;
          email?: string | null;
          phone?: string | null;
          website?: string | null;
          logo_url?: string | null;
          address?: string | null;
          city?: string | null;
          state?: string | null;
          country?: string | null;
          status?: OrganizationStatus;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          slug?: string;
          legal_name?: string | null;
          tax_id?: string | null;
          email?: string | null;
          phone?: string | null;
          website?: string | null;
          logo_url?: string | null;
          address?: string | null;
          city?: string | null;
          state?: string | null;
          country?: string | null;
          status?: OrganizationStatus;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      profiles: {
        Row: {
          id: string;
          full_name: string | null;
          email: string;
          avatar_url: string | null;
          phone: string | null;
          status: ProfileStatus;
          is_platform_admin: boolean;
          global_role: "user" | "platform_owner";
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          full_name?: string | null;
          email: string;
          avatar_url?: string | null;
          phone?: string | null;
          status?: ProfileStatus;
          is_platform_admin?: boolean;
          global_role?: "user" | "platform_owner";
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          full_name?: string | null;
          email?: string;
          avatar_url?: string | null;
          phone?: string | null;
          status?: ProfileStatus;
          is_platform_admin?: boolean;
          global_role?: "user" | "platform_owner";
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      organization_members: {
        Row: {
          id: string;
          organization_id: string;
          user_id: string;
          role: OrganizationRole;
          status: MemberStatus;
          joined_at: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          user_id: string;
          role?: OrganizationRole;
          status?: MemberStatus;
          joined_at?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          organization_id?: string;
          user_id?: string;
          role?: OrganizationRole;
          status?: MemberStatus;
          joined_at?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "organization_members_organization_id_fkey";
            columns: ["organization_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "organization_members_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          }
        ];
      };
      organization_settings: {
        Row: {
          id: string;
          organization_id: string;
          display_name: string | null;
          timezone: string;
          language: string;
          date_format: string;
          time_format: "24h" | "12h";
          logo_url: string | null;
          primary_color: string;
          secondary_color: string;
          presentation_preferences: Json;
          operational_params: Json;
          settings: Json;
          updated_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          display_name?: string | null;
          timezone?: string;
          language?: string;
          date_format?: string;
          time_format?: "24h" | "12h";
          logo_url?: string | null;
          primary_color?: string;
          secondary_color?: string;
          presentation_preferences?: Json;
          operational_params?: Json;
          settings?: Json;
          updated_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          organization_id?: string;
          display_name?: string | null;
          timezone?: string;
          language?: string;
          date_format?: string;
          time_format?: "24h" | "12h";
          logo_url?: string | null;
          primary_color?: string;
          secondary_color?: string;
          presentation_preferences?: Json;
          operational_params?: Json;
          settings?: Json;
          updated_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "organization_settings_organization_id_fkey";
            columns: ["organization_id"];
            isOneToOne: true;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          }
        ];
      };
      audit_logs: {
        Row: {
          id: string;
          organization_id: string;
          user_id: string | null;
          action: string;
          entity_type: string;
          entity_id: string | null;
          description: string | null;
          metadata: Json;
          created_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          user_id?: string | null;
          action: string;
          entity_type: string;
          entity_id?: string | null;
          description?: string | null;
          metadata?: Json;
          created_at?: string;
        };
        Update: {
          id?: string;
          organization_id?: string;
          user_id?: string | null;
          action?: string;
          entity_type?: string;
          entity_id?: string | null;
          description?: string | null;
          metadata?: Json;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "audit_logs_organization_id_fkey";
            columns: ["organization_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "audit_logs_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          }
        ];
      };
      organization_invitations: {
        Row: {
          id: string;
          organization_id: string;
          email: string;
          role: OrganizationRole;
          token_hash: string;
          invited_by: string | null;
          status: InvitationStatus;
          expires_at: string;
          accepted_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          email: string;
          role?: OrganizationRole;
          token_hash: string;
          invited_by?: string | null;
          status?: InvitationStatus;
          expires_at: string;
          accepted_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          organization_id?: string;
          email?: string;
          role?: OrganizationRole;
          token_hash?: string;
          invited_by?: string | null;
          status?: InvitationStatus;
          expires_at?: string;
          accepted_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "organization_invitations_organization_id_fkey";
            columns: ["organization_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          }
        ];
      };
      ci_types: {
        Row: {
          id: string;
          slug: string;
          name: string;
          category: string;
          requires_serial: boolean;
          requires_hardware_specs: boolean;
          sort_order: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          slug: string;
          name: string;
          category?: string;
          requires_serial?: boolean;
          requires_hardware_specs?: boolean;
          sort_order?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          slug?: string;
          name?: string;
          category?: string;
          requires_serial?: boolean;
          requires_hardware_specs?: boolean;
          sort_order?: number;
          created_at?: string;
        };
        Relationships: [];
      };
      configuration_items: {
        Row: {
          id: string;
          organization_id: string;
          ci_type_id: string;
          code: string;
          name: string;
          alternative_name: string | null;
          description: string | null;
          subcategory: string | null;
          tags: string[];
          external_id: string | null;
          manufacturer: string | null;
          model: string | null;
          serial_number: string | null;
          operational_status: CiOperationalStatus;
          lifecycle_status: CiLifecycleStatus;
          environment: CiEnvironment;
          criticality: CiCriticality;
          operational_priority: string | null;
          expected_availability: string | null;
          department: string | null;
          business_unit: string | null;
          cost_center: string | null;
          team_name: string | null;
          location: string | null;
          country: string | null;
          state: string | null;
          city: string | null;
          site_unit: string | null;
          building: string | null;
          floor: string | null;
          room: string | null;
          rack_position: string | null;
          owner_user_id: string | null;
          technical_owner_id: string | null;
          security_owner_id: string | null;
          data_classification: CiDataClassification | null;
          security_criticality: CiCriticality | null;
          external_network_exposed: boolean;
          security_notes: string | null;
          registration_source: string;
          general_notes: string | null;
          specifications: Json;
          created_by: string | null;
          updated_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          ci_type_id: string;
          code: string;
          name: string;
          alternative_name?: string | null;
          description?: string | null;
          subcategory?: string | null;
          tags?: string[];
          external_id?: string | null;
          manufacturer?: string | null;
          model?: string | null;
          serial_number?: string | null;
          operational_status?: CiOperationalStatus;
          lifecycle_status?: CiLifecycleStatus;
          environment?: CiEnvironment;
          criticality?: CiCriticality;
          operational_priority?: string | null;
          expected_availability?: string | null;
          department?: string | null;
          business_unit?: string | null;
          cost_center?: string | null;
          team_name?: string | null;
          location?: string | null;
          country?: string | null;
          state?: string | null;
          city?: string | null;
          site_unit?: string | null;
          building?: string | null;
          floor?: string | null;
          room?: string | null;
          rack_position?: string | null;
          owner_user_id?: string | null;
          technical_owner_id?: string | null;
          security_owner_id?: string | null;
          data_classification?: CiDataClassification | null;
          security_criticality?: CiCriticality | null;
          external_network_exposed?: boolean;
          security_notes?: string | null;
          registration_source?: string;
          general_notes?: string | null;
          specifications?: Json;
          created_by?: string | null;
          updated_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          organization_id?: string;
          ci_type_id?: string;
          code?: string;
          name?: string;
          alternative_name?: string | null;
          description?: string | null;
          subcategory?: string | null;
          tags?: string[];
          external_id?: string | null;
          manufacturer?: string | null;
          model?: string | null;
          serial_number?: string | null;
          operational_status?: CiOperationalStatus;
          lifecycle_status?: CiLifecycleStatus;
          environment?: CiEnvironment;
          criticality?: CiCriticality;
          operational_priority?: string | null;
          expected_availability?: string | null;
          department?: string | null;
          business_unit?: string | null;
          cost_center?: string | null;
          team_name?: string | null;
          location?: string | null;
          country?: string | null;
          state?: string | null;
          city?: string | null;
          site_unit?: string | null;
          building?: string | null;
          floor?: string | null;
          room?: string | null;
          rack_position?: string | null;
          owner_user_id?: string | null;
          technical_owner_id?: string | null;
          security_owner_id?: string | null;
          data_classification?: CiDataClassification | null;
          security_criticality?: CiCriticality | null;
          external_network_exposed?: boolean;
          security_notes?: string | null;
          registration_source?: string;
          general_notes?: string | null;
          specifications?: Json;
          created_by?: string | null;
          updated_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "configuration_items_organization_id_fkey";
            columns: ["organization_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "configuration_items_ci_type_id_fkey";
            columns: ["ci_type_id"];
            isOneToOne: false;
            referencedRelation: "ci_types";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "configuration_items_owner_user_id_fkey";
            columns: ["owner_user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          }
        ];
      };
      ci_relationships: {
        Row: {
          id: string;
          organization_id: string;
          source_ci_id: string;
          target_ci_id: string;
          relationship_type: CiRelationshipType;
          description: string | null;
          notes: string | null;
          status: "active" | "inactive";
          created_by: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          source_ci_id: string;
          target_ci_id: string;
          relationship_type: CiRelationshipType;
          description?: string | null;
          notes?: string | null;
          status?: "active" | "inactive";
          created_by?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          organization_id?: string;
          source_ci_id?: string;
          target_ci_id?: string;
          relationship_type?: CiRelationshipType;
          description?: string | null;
          notes?: string | null;
          status?: "active" | "inactive";
          created_by?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "ci_relationships_organization_id_fkey";
            columns: ["organization_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ci_relationships_source_ci_id_fkey";
            columns: ["source_ci_id"];
            isOneToOne: false;
            referencedRelation: "configuration_items";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ci_relationships_target_ci_id_fkey";
            columns: ["target_ci_id"];
            isOneToOne: false;
            referencedRelation: "configuration_items";
            referencedColumns: ["id"];
          }
        ];
      };
      asset_categories: {
        Row: {
          id: string;
          slug: string;
          name: string;
          default_ci_type_id: string | null;
          sort_order: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          slug: string;
          name: string;
          default_ci_type_id?: string | null;
          sort_order?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          slug?: string;
          name?: string;
          default_ci_type_id?: string | null;
          sort_order?: number;
          created_at?: string;
        };
        Relationships: [];
      };
      asset_suppliers: {
        Row: {
          id: string;
          organization_id: string;
          corporate_name: string;
          trade_name: string | null;
          tax_id: string | null;
          contact_name: string | null;
          email: string | null;
          phone: string | null;
          address: string | null;
          notes: string | null;
          status: "active" | "inactive";
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          corporate_name: string;
          trade_name?: string | null;
          tax_id?: string | null;
          contact_name?: string | null;
          email?: string | null;
          phone?: string | null;
          address?: string | null;
          notes?: string | null;
          status?: "active" | "inactive";
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          organization_id?: string;
          corporate_name?: string;
          trade_name?: string | null;
          tax_id?: string | null;
          contact_name?: string | null;
          email?: string | null;
          phone?: string | null;
          address?: string | null;
          notes?: string | null;
          status?: "active" | "inactive";
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      assets: {
        Row: {
          id: string;
          organization_id: string;
          category_id: string;
          ci_id: string | null;
          supplier_id: string | null;
          name: string;
          asset_tag: string;
          internal_code: string | null;
          subcategory: string | null;
          description: string | null;
          manufacturer: string | null;
          model: string | null;
          serial_number: string | null;
          external_id: string | null;
          acquisition_date: string | null;
          receipt_date: string | null;
          purchase_order: string | null;
          invoice_number: string | null;
          acquisition_value: number | null;
          currency: string;
          acquisition_department: string | null;
          original_value: number | null;
          current_value: number | null;
          depreciation_method: string | null;
          useful_life_months: number | null;
          depreciation_start_date: string | null;
          residual_value: number | null;
          accounting_status: string | null;
          has_warranty: boolean;
          warranty_start_date: string | null;
          warranty_end_date: string | null;
          warranty_provider: string | null;
          contract_name: string | null;
          contract_number: string | null;
          contract_start_date: string | null;
          contract_end_date: string | null;
          contract_value: number | null;
          coverage_type: string | null;
          support_type: string | null;
          sla: string | null;
          warranty_notes: string | null;
          department: string | null;
          cost_center: string | null;
          assigned_user_id: string | null;
          team_name: string | null;
          manager_user_id: string | null;
          country: string | null;
          state: string | null;
          city: string | null;
          site_unit: string | null;
          building: string | null;
          floor: string | null;
          room: string | null;
          rack_position: string | null;
          patrimonial_status: AssetPatrimonialStatus;
          usage_status: AssetUsageStatus;
          lifecycle_status: AssetLifecycleStatus;
          notes: string | null;
          created_by: string | null;
          updated_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          category_id: string;
          ci_id?: string | null;
          supplier_id?: string | null;
          name: string;
          asset_tag: string;
          internal_code?: string | null;
          subcategory?: string | null;
          description?: string | null;
          manufacturer?: string | null;
          model?: string | null;
          serial_number?: string | null;
          external_id?: string | null;
          acquisition_date?: string | null;
          receipt_date?: string | null;
          purchase_order?: string | null;
          invoice_number?: string | null;
          acquisition_value?: number | null;
          currency?: string;
          acquisition_department?: string | null;
          original_value?: number | null;
          current_value?: number | null;
          depreciation_method?: string | null;
          useful_life_months?: number | null;
          depreciation_start_date?: string | null;
          residual_value?: number | null;
          accounting_status?: string | null;
          has_warranty?: boolean;
          warranty_start_date?: string | null;
          warranty_end_date?: string | null;
          warranty_provider?: string | null;
          contract_name?: string | null;
          contract_number?: string | null;
          contract_start_date?: string | null;
          contract_end_date?: string | null;
          contract_value?: number | null;
          coverage_type?: string | null;
          support_type?: string | null;
          sla?: string | null;
          warranty_notes?: string | null;
          department?: string | null;
          cost_center?: string | null;
          assigned_user_id?: string | null;
          team_name?: string | null;
          manager_user_id?: string | null;
          country?: string | null;
          state?: string | null;
          city?: string | null;
          site_unit?: string | null;
          building?: string | null;
          floor?: string | null;
          room?: string | null;
          rack_position?: string | null;
          patrimonial_status?: AssetPatrimonialStatus;
          usage_status?: AssetUsageStatus;
          lifecycle_status?: AssetLifecycleStatus;
          notes?: string | null;
          created_by?: string | null;
          updated_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          organization_id?: string;
          category_id?: string;
          ci_id?: string | null;
          supplier_id?: string | null;
          name?: string;
          asset_tag?: string;
          internal_code?: string | null;
          subcategory?: string | null;
          description?: string | null;
          manufacturer?: string | null;
          model?: string | null;
          serial_number?: string | null;
          external_id?: string | null;
          acquisition_date?: string | null;
          receipt_date?: string | null;
          purchase_order?: string | null;
          invoice_number?: string | null;
          acquisition_value?: number | null;
          currency?: string;
          acquisition_department?: string | null;
          original_value?: number | null;
          current_value?: number | null;
          depreciation_method?: string | null;
          useful_life_months?: number | null;
          depreciation_start_date?: string | null;
          residual_value?: number | null;
          accounting_status?: string | null;
          has_warranty?: boolean;
          warranty_start_date?: string | null;
          warranty_end_date?: string | null;
          warranty_provider?: string | null;
          contract_name?: string | null;
          contract_number?: string | null;
          contract_start_date?: string | null;
          contract_end_date?: string | null;
          contract_value?: number | null;
          coverage_type?: string | null;
          support_type?: string | null;
          sla?: string | null;
          warranty_notes?: string | null;
          department?: string | null;
          cost_center?: string | null;
          assigned_user_id?: string | null;
          team_name?: string | null;
          manager_user_id?: string | null;
          country?: string | null;
          state?: string | null;
          city?: string | null;
          site_unit?: string | null;
          building?: string | null;
          floor?: string | null;
          room?: string | null;
          rack_position?: string | null;
          patrimonial_status?: AssetPatrimonialStatus;
          usage_status?: AssetUsageStatus;
          lifecycle_status?: AssetLifecycleStatus;
          notes?: string | null;
          created_by?: string | null;
          updated_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "assets_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "asset_categories";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "assets_ci_id_fkey";
            columns: ["ci_id"];
            isOneToOne: true;
            referencedRelation: "configuration_items";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "assets_supplier_id_fkey";
            columns: ["supplier_id"];
            isOneToOne: false;
            referencedRelation: "asset_suppliers";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "assets_assigned_user_id_fkey";
            columns: ["assigned_user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          }
        ];
      };
      asset_movements: {
        Row: {
          id: string;
          organization_id: string;
          asset_id: string;
          movement_type: AssetMovementType;
          previous_user_id: string | null;
          new_user_id: string | null;
          previous_department: string | null;
          new_department: string | null;
          previous_location: string | null;
          new_location: string | null;
          previous_lifecycle_status: string | null;
          new_lifecycle_status: string | null;
          reason: string | null;
          notes: string | null;
          performed_by: string | null;
          performed_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          asset_id: string;
          movement_type: AssetMovementType;
          previous_user_id?: string | null;
          new_user_id?: string | null;
          previous_department?: string | null;
          new_department?: string | null;
          previous_location?: string | null;
          new_location?: string | null;
          previous_lifecycle_status?: string | null;
          new_lifecycle_status?: string | null;
          reason?: string | null;
          notes?: string | null;
          performed_by?: string | null;
          performed_at?: string;
        };
        Update: never;
        Relationships: [];
      };
      asset_maintenances: {
        Row: {
          id: string;
          organization_id: string;
          asset_id: string;
          maintenance_type: AssetMaintenanceType;
          opened_at: string;
          started_at: string | null;
          completed_at: string | null;
          supplier_id: string | null;
          technician_name: string | null;
          problem_description: string;
          service_performed: string | null;
          parts_replaced: string | null;
          cost: number | null;
          status: AssetMaintenanceStatus;
          notes: string | null;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          asset_id: string;
          maintenance_type: AssetMaintenanceType;
          opened_at?: string;
          started_at?: string | null;
          completed_at?: string | null;
          supplier_id?: string | null;
          technician_name?: string | null;
          problem_description: string;
          service_performed?: string | null;
          parts_replaced?: string | null;
          cost?: number | null;
          status?: AssetMaintenanceStatus;
          notes?: string | null;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          organization_id?: string;
          asset_id?: string;
          maintenance_type?: AssetMaintenanceType;
          opened_at?: string;
          started_at?: string | null;
          completed_at?: string | null;
          supplier_id?: string | null;
          technician_name?: string | null;
          problem_description?: string;
          service_performed?: string | null;
          parts_replaced?: string | null;
          cost?: number | null;
          status?: AssetMaintenanceStatus;
          notes?: string | null;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "asset_maintenances_supplier_id_fkey";
            columns: ["supplier_id"];
            isOneToOne: false;
            referencedRelation: "asset_suppliers";
            referencedColumns: ["id"];
          }
        ];
      };
      software_products: {
        Row: {
          id: string;
          organization_id: string;
          ci_id: string | null;
          commercial_name: string;
          product_name: string;
          publisher: string;
          category: SoftwareCategory;
          description: string | null;
          internal_code: string | null;
          external_id: string | null;
          version: string | null;
          edition: string | null;
          build: string | null;
          architecture: string | null;
          compatible_os: string | null;
          platform: string | null;
          deployment_type: string | null;
          technical_requirements: string | null;
          technical_owner_id: string | null;
          business_owner_name: string | null;
          department: string | null;
          criticality: CiCriticality;
          status: "active" | "inactive" | "archived";
          created_by: string | null;
          updated_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          ci_id?: string | null;
          commercial_name: string;
          product_name: string;
          publisher: string;
          category?: SoftwareCategory;
          description?: string | null;
          internal_code?: string | null;
          external_id?: string | null;
          version?: string | null;
          edition?: string | null;
          build?: string | null;
          architecture?: string | null;
          compatible_os?: string | null;
          platform?: string | null;
          deployment_type?: string | null;
          technical_requirements?: string | null;
          technical_owner_id?: string | null;
          business_owner_name?: string | null;
          department?: string | null;
          criticality?: CiCriticality;
          status?: "active" | "inactive" | "archived";
          created_by?: string | null;
          updated_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          organization_id?: string;
          ci_id?: string | null;
          commercial_name?: string;
          product_name?: string;
          publisher?: string;
          category?: SoftwareCategory;
          description?: string | null;
          internal_code?: string | null;
          external_id?: string | null;
          version?: string | null;
          edition?: string | null;
          build?: string | null;
          architecture?: string | null;
          compatible_os?: string | null;
          platform?: string | null;
          deployment_type?: string | null;
          technical_requirements?: string | null;
          technical_owner_id?: string | null;
          business_owner_name?: string | null;
          department?: string | null;
          criticality?: CiCriticality;
          status?: "active" | "inactive" | "archived";
          created_by?: string | null;
          updated_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      software_licenses: {
        Row: {
          id: string;
          organization_id: string;
          product_id: string;
          supplier_id: string | null;
          license_name: string;
          publisher: string | null;
          contract_reference: string | null;
          license_type: string | null;
          modality: SoftwareLicenseModality;
          purchased_qty: number;
          contracted_qty: number;
          consumed_qty: number | null;
          usage_limits: string | null;
          contractual_restrictions: string | null;
          upgrade_rights: boolean;
          downgrade_rights: boolean;
          transfer_rights: boolean;
          acquisition_date: string | null;
          start_date: string | null;
          end_date: string | null;
          auto_renew: boolean;
          renewal_notice_days: number | null;
          status: SoftwareLicenseStatus;
          acquisition_value: number | null;
          currency: string;
          recurring_cost: number | null;
          billing_cycle: "monthly" | "quarterly" | "annual" | "one_time" | "other";
          contract_number: string | null;
          cost_center: string | null;
          notes: string | null;
          created_by: string | null;
          updated_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          product_id: string;
          supplier_id?: string | null;
          license_name: string;
          publisher?: string | null;
          contract_reference?: string | null;
          license_type?: string | null;
          modality?: SoftwareLicenseModality;
          purchased_qty?: number;
          contracted_qty?: number;
          consumed_qty?: number | null;
          usage_limits?: string | null;
          contractual_restrictions?: string | null;
          upgrade_rights?: boolean;
          downgrade_rights?: boolean;
          transfer_rights?: boolean;
          acquisition_date?: string | null;
          start_date?: string | null;
          end_date?: string | null;
          auto_renew?: boolean;
          renewal_notice_days?: number | null;
          status?: SoftwareLicenseStatus;
          acquisition_value?: number | null;
          currency?: string;
          recurring_cost?: number | null;
          billing_cycle?: "monthly" | "quarterly" | "annual" | "one_time" | "other";
          contract_number?: string | null;
          cost_center?: string | null;
          notes?: string | null;
          created_by?: string | null;
          updated_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          organization_id?: string;
          product_id?: string;
          supplier_id?: string | null;
          license_name?: string;
          publisher?: string | null;
          contract_reference?: string | null;
          license_type?: string | null;
          modality?: SoftwareLicenseModality;
          purchased_qty?: number;
          contracted_qty?: number;
          consumed_qty?: number | null;
          usage_limits?: string | null;
          contractual_restrictions?: string | null;
          upgrade_rights?: boolean;
          downgrade_rights?: boolean;
          transfer_rights?: boolean;
          acquisition_date?: string | null;
          start_date?: string | null;
          end_date?: string | null;
          auto_renew?: boolean;
          renewal_notice_days?: number | null;
          status?: SoftwareLicenseStatus;
          acquisition_value?: number | null;
          currency?: string;
          recurring_cost?: number | null;
          billing_cycle?: "monthly" | "quarterly" | "annual" | "one_time" | "other";
          contract_number?: string | null;
          cost_center?: string | null;
          notes?: string | null;
          created_by?: string | null;
          updated_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      software_installations: {
        Row: {
          id: string;
          organization_id: string;
          product_id: string;
          ci_id: string;
          assigned_user_id: string | null;
          license_id: string | null;
          installed_version: string | null;
          edition: string | null;
          environment: CiEnvironment;
          installed_at: string | null;
          source: SoftwareInstallationSource;
          status: SoftwareInstallationStatus;
          notes: string | null;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          product_id: string;
          ci_id: string;
          assigned_user_id?: string | null;
          license_id?: string | null;
          installed_version?: string | null;
          edition?: string | null;
          environment?: CiEnvironment;
          installed_at?: string | null;
          source?: SoftwareInstallationSource;
          status?: SoftwareInstallationStatus;
          notes?: string | null;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          organization_id?: string;
          product_id?: string;
          ci_id?: string;
          assigned_user_id?: string | null;
          license_id?: string | null;
          installed_version?: string | null;
          edition?: string | null;
          environment?: CiEnvironment;
          installed_at?: string | null;
          source?: SoftwareInstallationSource;
          status?: SoftwareInstallationStatus;
          notes?: string | null;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      software_license_assignments: {
        Row: {
          id: string;
          organization_id: string;
          license_id: string;
          product_id: string;
          recipient_type: LicenseRecipientType;
          recipient_user_id: string | null;
          recipient_ci_id: string | null;
          recipient_label: string;
          assigned_at: string;
          assigned_by: string | null;
          status: "active" | "revoked";
          revoked_at: string | null;
          revocation_reason: string | null;
          notes: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          license_id: string;
          product_id: string;
          recipient_type?: LicenseRecipientType;
          recipient_user_id?: string | null;
          recipient_ci_id?: string | null;
          recipient_label: string;
          assigned_at?: string;
          assigned_by?: string | null;
          status?: "active" | "revoked";
          revoked_at?: string | null;
          revocation_reason?: string | null;
          notes?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          organization_id?: string;
          license_id?: string;
          product_id?: string;
          recipient_type?: LicenseRecipientType;
          recipient_user_id?: string | null;
          recipient_ci_id?: string | null;
          recipient_label?: string;
          assigned_at?: string;
          assigned_by?: string | null;
          status?: "active" | "revoked";
          revoked_at?: string | null;
          revocation_reason?: string | null;
          notes?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      saas_subscriptions: {
        Row: {
          id: string;
          organization_id: string;
          supplier_id: string | null;
          app_name: string;
          url: string | null;
          category: string;
          business_owner: string | null;
          technical_owner_id: string | null;
          department: string | null;
          contracted_users: number;
          assigned_users: number;
          recurring_cost: number | null;
          currency: string;
          billing_cycle: "monthly" | "quarterly" | "annual" | "other";
          start_date: string | null;
          renewal_date: string | null;
          end_date: string | null;
          contract_number: string | null;
          status: SaasSubscriptionStatus;
          notes: string | null;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          supplier_id?: string | null;
          app_name: string;
          url?: string | null;
          category?: string;
          business_owner?: string | null;
          technical_owner_id?: string | null;
          department?: string | null;
          contracted_users?: number;
          assigned_users?: number;
          recurring_cost?: number | null;
          currency?: string;
          billing_cycle?: "monthly" | "quarterly" | "annual" | "other";
          start_date?: string | null;
          renewal_date?: string | null;
          end_date?: string | null;
          contract_number?: string | null;
          status?: SaasSubscriptionStatus;
          notes?: string | null;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          organization_id?: string;
          supplier_id?: string | null;
          app_name?: string;
          url?: string | null;
          category?: string;
          business_owner?: string | null;
          technical_owner_id?: string | null;
          department?: string | null;
          contracted_users?: number;
          assigned_users?: number;
          recurring_cost?: number | null;
          currency?: string;
          billing_cycle?: "monthly" | "quarterly" | "annual" | "other";
          start_date?: string | null;
          renewal_date?: string | null;
          end_date?: string | null;
          contract_number?: string | null;
          status?: SaasSubscriptionStatus;
          notes?: string | null;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      discovery_configurations: {
        Row: {
          id: string;
          organization_id: string;
          name: string;
          description: string | null;
          method: DiscoveryMethod;
          connector_type: DiscoveryConnectorType;
          credential_id: string | null;
          scope_targets: string[];
          environment: CiEnvironment;
          require_approval_for_new_cis: boolean;
          auto_update_existing_cis: boolean;
          schedule_frequency: DiscoveryScheduleFrequency;
          schedule_cron_or_interval: string | null;
          schedule_start_at: string | null;
          schedule_enabled: boolean;
          is_active: boolean;
          created_by: string | null;
          updated_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          name: string;
          description?: string | null;
          method: DiscoveryMethod;
          connector_type?: DiscoveryConnectorType;
          credential_id?: string | null;
          scope_targets?: string[];
          environment?: CiEnvironment;
          require_approval_for_new_cis?: boolean;
          auto_update_existing_cis?: boolean;
          schedule_frequency?: DiscoveryScheduleFrequency;
          schedule_cron_or_interval?: string | null;
          schedule_start_at?: string | null;
          schedule_enabled?: boolean;
          is_active?: boolean;
          created_by?: string | null;
          updated_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          name?: string;
          description?: string | null;
          method?: DiscoveryMethod;
          connector_type?: DiscoveryConnectorType;
          credential_id?: string | null;
          scope_targets?: string[];
          environment?: CiEnvironment;
          require_approval_for_new_cis?: boolean;
          auto_update_existing_cis?: boolean;
          schedule_frequency?: DiscoveryScheduleFrequency;
          schedule_cron_or_interval?: string | null;
          schedule_start_at?: string | null;
          schedule_enabled?: boolean;
          is_active?: boolean;
          updated_by?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      discovery_credentials: {
        Row: {
          id: string;
          organization_id: string;
          connector_type: DiscoveryConnectorType;
          name: string;
          description: string | null;
          config_public: Json;
          encrypted_secrets: string;
          is_active: boolean;
          created_by: string | null;
          updated_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          connector_type: DiscoveryConnectorType;
          name: string;
          description?: string | null;
          config_public?: Json;
          encrypted_secrets: string;
          is_active?: boolean;
          created_by?: string | null;
          updated_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          name?: string;
          description?: string | null;
          config_public?: Json;
          encrypted_secrets?: string;
          is_active?: boolean;
          updated_by?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      discovery_jobs: {
        Row: {
          id: string;
          organization_id: string;
          configuration_id: string | null;
          job_code: string;
          title: string;
          method: DiscoveryMethod;
          connector_type: string;
          credential_id: string | null;
          scope_summary: string | null;
          status: DiscoveryJobStatus;
          execution_mode: DiscoveryExecutionMode;
          triggered_by: string | null;
          created_at: string;
          started_at: string | null;
          finished_at: string | null;
          total_found: number;
          new_count: number;
          updated_count: number;
          duplicate_count: number;
          conflict_count: number;
          failed_count: number;
          error_message: string | null;
          warnings: Json;
        };
        Insert: {
          id?: string;
          organization_id: string;
          configuration_id?: string | null;
          job_code: string;
          title: string;
          method: DiscoveryMethod;
          connector_type?: string;
          credential_id?: string | null;
          scope_summary?: string | null;
          status?: DiscoveryJobStatus;
          execution_mode?: DiscoveryExecutionMode;
          triggered_by?: string | null;
          created_at?: string;
          started_at?: string | null;
          finished_at?: string | null;
          total_found?: number;
          new_count?: number;
          updated_count?: number;
          duplicate_count?: number;
          conflict_count?: number;
          failed_count?: number;
          error_message?: string | null;
          warnings?: Json;
        };
        Update: {
          status?: DiscoveryJobStatus;
          started_at?: string | null;
          finished_at?: string | null;
          total_found?: number;
          new_count?: number;
          updated_count?: number;
          duplicate_count?: number;
          conflict_count?: number;
          failed_count?: number;
          error_message?: string | null;
          warnings?: Json;
        };
        Relationships: [];
      };
      discovery_results: {
        Row: {
          id: string;
          organization_id: string;
          job_id: string;
          hostname: string | null;
          ip_address: string | null;
          mac_address: string | null;
          fqdn: string | null;
          manufacturer: string | null;
          model: string | null;
          serial_number: string | null;
          device_identifier: string | null;
          device_type: string;
          environment: CiEnvironment;
          source_reliability: DiscoverySourceReliability;
          os_data: Json;
          hardware_data: Json;
          infrastructure_data: Json;
          software_data: Json;
          raw_payload: Json;
          match_status: DiscoveryResultMatchStatus;
          matched_ci_id: string | null;
          matched_asset_id: string | null;
          duplicate_candidate_ci_ids: string[];
          conflict_details: Json;
          approval_status: DiscoveryApprovalStatus;
          reviewed_by: string | null;
          reviewed_at: string | null;
          review_notes: string | null;
          collected_at: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          job_id: string;
          hostname?: string | null;
          ip_address?: string | null;
          mac_address?: string | null;
          fqdn?: string | null;
          manufacturer?: string | null;
          model?: string | null;
          serial_number?: string | null;
          device_identifier?: string | null;
          device_type?: string;
          environment?: CiEnvironment;
          source_reliability?: DiscoverySourceReliability;
          os_data?: Json;
          hardware_data?: Json;
          infrastructure_data?: Json;
          software_data?: Json;
          raw_payload?: Json;
          match_status?: DiscoveryResultMatchStatus;
          matched_ci_id?: string | null;
          matched_asset_id?: string | null;
          duplicate_candidate_ci_ids?: string[];
          conflict_details?: Json;
          approval_status?: DiscoveryApprovalStatus;
          reviewed_by?: string | null;
          reviewed_at?: string | null;
          review_notes?: string | null;
          collected_at?: string;
          created_at?: string;
        };
        Update: {
          match_status?: DiscoveryResultMatchStatus;
          matched_ci_id?: string | null;
          matched_asset_id?: string | null;
          duplicate_candidate_ci_ids?: string[];
          conflict_details?: Json;
          approval_status?: DiscoveryApprovalStatus;
          reviewed_by?: string | null;
          reviewed_at?: string | null;
          review_notes?: string | null;
        };
        Relationships: [];
      };
      discovery_findings: {
        Row: {
          id: string;
          organization_id: string;
          job_id: string;
          result_id: string | null;
          finding_type: DiscoveryFindingType;
          severity: "info" | "warning" | "critical";
          title: string;
          description: string | null;
          related_ci_id: string | null;
          related_asset_id: string | null;
          details: Json;
          status: "open" | "acknowledged" | "resolved" | "dismissed";
          created_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          job_id: string;
          result_id?: string | null;
          finding_type: DiscoveryFindingType;
          severity?: "info" | "warning" | "critical";
          title: string;
          description?: string | null;
          related_ci_id?: string | null;
          related_asset_id?: string | null;
          details?: Json;
          status?: "open" | "acknowledged" | "resolved" | "dismissed";
          created_at?: string;
        };
        Update: {
          status?: "open" | "acknowledged" | "resolved" | "dismissed";
        };
        Relationships: [];
      };
      incident_categories: {
        Row: {
          id: string;
          organization_id: string | null;
          slug: string;
          name: string;
          subcategories: string[];
          is_active: boolean;
          sort_order: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          organization_id?: string | null;
          slug: string;
          name: string;
          subcategories?: string[];
          is_active?: boolean;
          sort_order?: number;
          created_at?: string;
        };
        Update: {
          name?: string;
          subcategories?: string[];
          is_active?: boolean;
          sort_order?: number;
        };
        Relationships: [];
      };
      incident_priority_matrix: {
        Row: {
          id: string;
          organization_id: string;
          impact: IncidentImpact;
          urgency: IncidentUrgency;
          priority: IncidentPriority;
          updated_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          impact: IncidentImpact;
          urgency: IncidentUrgency;
          priority: IncidentPriority;
          updated_at?: string;
        };
        Update: {
          priority?: IncidentPriority;
          updated_at?: string;
        };
        Relationships: [];
      };
      incident_sla_policies: {
        Row: {
          id: string;
          organization_id: string;
          name: string;
          description: string | null;
          priority: IncidentPriority;
          first_response_minutes: number;
          resolution_minutes: number;
          calendar_type: "24x7" | "business_hours";
          calendar_id: string | null;
          business_start_hour: number;
          business_end_hour: number;
          business_days: number[];
          conditions: Json;
          version: number;
          is_active: boolean;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          name: string;
          description?: string | null;
          priority: IncidentPriority;
          first_response_minutes: number;
          resolution_minutes: number;
          calendar_type?: "24x7" | "business_hours";
          calendar_id?: string | null;
          business_start_hour?: number;
          business_end_hour?: number;
          business_days?: number[];
          conditions?: Json;
          version?: number;
          is_active?: boolean;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          name?: string;
          description?: string | null;
          priority?: IncidentPriority;
          first_response_minutes?: number;
          resolution_minutes?: number;
          calendar_type?: "24x7" | "business_hours";
          calendar_id?: string | null;
          business_start_hour?: number;
          business_end_hour?: number;
          business_days?: number[];
          conditions?: Json;
          version?: number;
          is_active?: boolean;
          updated_at?: string;
        };
        Relationships: [];
      };
      incidents: {
        Row: {
          id: string;
          organization_id: string;
          incident_number: string;
          title: string;
          description: string;
          opened_at: string;
          requester_user_id: string | null;
          requester_name: string;
          requester_email: string | null;
          requester_department: string | null;
          requester_location: string | null;
          channel: IncidentChannel;
          origin: IncidentOrigin;
          category_id: string | null;
          category_name: string;
          subcategory: string | null;
          incident_type: IncidentType;
          affected_service: string | null;
          environment: CiEnvironment;
          ci_id: string | null;
          asset_id: string | null;
          software_product_id: string | null;
          impact: IncidentImpact;
          urgency: IncidentUrgency;
          priority: IncidentPriority;
          priority_overridden: boolean;
          priority_justification: string | null;
          status: IncidentStatus;
          assigned_user_id: string | null;
          assigned_group: string | null;
          sla_policy_id: string | null;
          first_response_due_at: string | null;
          resolution_due_at: string | null;
          first_responded_at: string | null;
          sla_paused_at: string | null;
          sla_paused_seconds: number;
          sla_status: IncidentSlaStatus;
          symptoms: string | null;
          observed_impact: string | null;
          diagnosis: string | null;
          root_cause: string | null;
          actions_taken: string | null;
          resolution_summary: string | null;
          technical_notes: string | null;
          resolved_by: string | null;
          resolved_at: string | null;
          closed_by: string | null;
          closed_at: string | null;
          reopened_count: number;
          created_by: string | null;
          updated_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          incident_number: string;
          title: string;
          description: string;
          opened_at?: string;
          requester_user_id?: string | null;
          requester_name: string;
          requester_email?: string | null;
          requester_department?: string | null;
          requester_location?: string | null;
          channel?: IncidentChannel;
          origin?: IncidentOrigin;
          category_id?: string | null;
          category_name?: string;
          subcategory?: string | null;
          incident_type?: IncidentType;
          affected_service?: string | null;
          environment?: CiEnvironment;
          ci_id?: string | null;
          asset_id?: string | null;
          software_product_id?: string | null;
          impact: IncidentImpact;
          urgency: IncidentUrgency;
          priority: IncidentPriority;
          priority_overridden?: boolean;
          priority_justification?: string | null;
          status?: IncidentStatus;
          assigned_user_id?: string | null;
          assigned_group?: string | null;
          sla_policy_id?: string | null;
          first_response_due_at?: string | null;
          resolution_due_at?: string | null;
          first_responded_at?: string | null;
          sla_paused_at?: string | null;
          sla_paused_seconds?: number;
          sla_status?: IncidentSlaStatus;
          symptoms?: string | null;
          observed_impact?: string | null;
          diagnosis?: string | null;
          root_cause?: string | null;
          actions_taken?: string | null;
          resolution_summary?: string | null;
          technical_notes?: string | null;
          resolved_by?: string | null;
          resolved_at?: string | null;
          closed_by?: string | null;
          closed_at?: string | null;
          reopened_count?: number;
          created_by?: string | null;
          updated_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          title?: string;
          description?: string;
          channel?: IncidentChannel;
          origin?: IncidentOrigin;
          category_id?: string | null;
          category_name?: string;
          subcategory?: string | null;
          incident_type?: IncidentType;
          affected_service?: string | null;
          environment?: CiEnvironment;
          ci_id?: string | null;
          asset_id?: string | null;
          software_product_id?: string | null;
          impact?: IncidentImpact;
          urgency?: IncidentUrgency;
          priority?: IncidentPriority;
          priority_overridden?: boolean;
          priority_justification?: string | null;
          status?: IncidentStatus;
          assigned_user_id?: string | null;
          assigned_group?: string | null;
          sla_policy_id?: string | null;
          first_response_due_at?: string | null;
          resolution_due_at?: string | null;
          first_responded_at?: string | null;
          sla_paused_at?: string | null;
          sla_paused_seconds?: number;
          sla_status?: IncidentSlaStatus;
          symptoms?: string | null;
          observed_impact?: string | null;
          diagnosis?: string | null;
          root_cause?: string | null;
          actions_taken?: string | null;
          resolution_summary?: string | null;
          technical_notes?: string | null;
          resolved_by?: string | null;
          resolved_at?: string | null;
          closed_by?: string | null;
          closed_at?: string | null;
          reopened_count?: number;
          updated_by?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      incident_activities: {
        Row: {
          id: string;
          organization_id: string;
          incident_id: string;
          activity_type: IncidentActivityType;
          is_internal: boolean;
          body: string;
          metadata: Json;
          author_id: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          incident_id: string;
          activity_type: IncidentActivityType;
          is_internal?: boolean;
          body: string;
          metadata?: Json;
          author_id?: string | null;
          created_at?: string;
        };
        Update: never;
        Relationships: [];
      };
      incident_assignments: {
        Row: {
          id: string;
          organization_id: string;
          incident_id: string;
          previous_user_id: string | null;
          new_user_id: string | null;
          previous_group: string | null;
          new_group: string | null;
          assigned_by: string | null;
          reason: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          incident_id: string;
          previous_user_id?: string | null;
          new_user_id?: string | null;
          previous_group?: string | null;
          new_group?: string | null;
          assigned_by?: string | null;
          reason?: string | null;
          created_at?: string;
        };
        Update: never;
        Relationships: [];
      };
      incident_relationships: {
        Row: {
          id: string;
          organization_id: string;
          source_incident_id: string;
          target_incident_id: string;
          relationship_type: IncidentRelationshipType;
          notes: string | null;
          created_by: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          source_incident_id: string;
          target_incident_id: string;
          relationship_type: IncidentRelationshipType;
          notes?: string | null;
          created_by?: string | null;
          created_at?: string;
        };
        Update: never;
        Relationships: [];
      };
      problem_categories: {
        Row: {
          id: string;
          organization_id: string | null;
          slug: string;
          name: string;
          is_active: boolean;
          sort_order: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          organization_id?: string | null;
          slug: string;
          name: string;
          is_active?: boolean;
          sort_order?: number;
          created_at?: string;
        };
        Update: { name?: string; is_active?: boolean };
        Relationships: [];
      };
      problems: {
        Row: {
          id: string;
          organization_id: string;
          problem_number: string;
          title: string;
          description: string;
          opened_at: string;
          origin: ProblemOrigin;
          problem_type: ProblemType;
          category_id: string | null;
          category_name: string;
          subcategory: string | null;
          affected_service: string | null;
          service_criticality: CiCriticality;
          environment: CiEnvironment;
          impact: IncidentImpact;
          urgency: IncidentUrgency;
          priority: IncidentPriority;
          priority_overridden: boolean;
          priority_justification: string | null;
          status: ProblemStatus;
          assigned_user_id: string | null;
          assigned_group: string | null;
          asset_id: string | null;
          software_product_id: string | null;
          resolution_summary: string | null;
          closure_justification: string | null;
          resolved_by: string | null;
          resolved_at: string | null;
          closed_by: string | null;
          closed_at: string | null;
          created_by: string | null;
          updated_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          problem_number: string;
          title: string;
          description: string;
          opened_at?: string;
          origin?: ProblemOrigin;
          problem_type?: ProblemType;
          category_id?: string | null;
          category_name?: string;
          subcategory?: string | null;
          affected_service?: string | null;
          service_criticality?: CiCriticality;
          environment?: CiEnvironment;
          impact: IncidentImpact;
          urgency: IncidentUrgency;
          priority: IncidentPriority;
          priority_overridden?: boolean;
          priority_justification?: string | null;
          status?: ProblemStatus;
          assigned_user_id?: string | null;
          assigned_group?: string | null;
          asset_id?: string | null;
          software_product_id?: string | null;
          resolution_summary?: string | null;
          closure_justification?: string | null;
          resolved_by?: string | null;
          resolved_at?: string | null;
          closed_by?: string | null;
          closed_at?: string | null;
          created_by?: string | null;
          updated_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          title?: string;
          description?: string;
          priority?: IncidentPriority;
          priority_overridden?: boolean;
          priority_justification?: string | null;
          status?: ProblemStatus;
          assigned_user_id?: string | null;
          assigned_group?: string | null;
          resolution_summary?: string | null;
          closure_justification?: string | null;
          resolved_by?: string | null;
          resolved_at?: string | null;
          closed_by?: string | null;
          closed_at?: string | null;
          updated_by?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      problem_incidents: {
        Row: {
          id: string;
          organization_id: string;
          problem_id: string;
          incident_id: string;
          linked_by: string | null;
          notes: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          problem_id: string;
          incident_id: string;
          linked_by?: string | null;
          notes?: string | null;
          created_at?: string;
        };
        Update: never;
        Relationships: [];
      };
      problem_cis: {
        Row: {
          id: string;
          organization_id: string;
          problem_id: string;
          ci_id: string;
          linked_by: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          problem_id: string;
          ci_id: string;
          linked_by?: string | null;
          created_at?: string;
        };
        Update: never;
        Relationships: [];
      };
      problem_rca_records: {
        Row: {
          id: string;
          organization_id: string;
          problem_id: string;
          root_cause_status: RootCauseStatus;
          symptoms: string | null;
          observed_problem: string | null;
          probable_cause: string | null;
          confirmed_root_cause: string | null;
          evidence_summary: string | null;
          hypotheses: string | null;
          tests_performed: string | null;
          test_results: string | null;
          contributing_factors: string | null;
          technical_impact: string | null;
          operational_impact: string | null;
          conclusions: string | null;
          updated_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          problem_id: string;
          root_cause_status?: RootCauseStatus;
          symptoms?: string | null;
          observed_problem?: string | null;
          probable_cause?: string | null;
          confirmed_root_cause?: string | null;
          evidence_summary?: string | null;
          hypotheses?: string | null;
          tests_performed?: string | null;
          test_results?: string | null;
          contributing_factors?: string | null;
          technical_impact?: string | null;
          operational_impact?: string | null;
          conclusions?: string | null;
          updated_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          root_cause_status?: RootCauseStatus;
          symptoms?: string | null;
          observed_problem?: string | null;
          probable_cause?: string | null;
          confirmed_root_cause?: string | null;
          evidence_summary?: string | null;
          hypotheses?: string | null;
          tests_performed?: string | null;
          test_results?: string | null;
          contributing_factors?: string | null;
          technical_impact?: string | null;
          operational_impact?: string | null;
          conclusions?: string | null;
          updated_by?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      problem_rca_items: {
        Row: {
          id: string;
          organization_id: string;
          problem_id: string;
          method: RcaMethod;
          category: string | null;
          prompt_or_step: string;
          answer_or_finding: string;
          conclusion: string | null;
          sort_order: number;
          created_by: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          problem_id: string;
          method: RcaMethod;
          category?: string | null;
          prompt_or_step: string;
          answer_or_finding: string;
          conclusion?: string | null;
          sort_order?: number;
          created_by?: string | null;
          created_at?: string;
        };
        Update: never;
        Relationships: [];
      };
      known_errors: {
        Row: {
          id: string;
          organization_id: string;
          problem_id: string;
          ke_number: string;
          title: string;
          description: string;
          known_symptoms: string;
          identified_cause: string | null;
          workaround: string;
          limitations: string | null;
          risks: string | null;
          operational_instructions: string | null;
          status: KnownErrorStatus;
          owner_user_id: string | null;
          approved_by: string | null;
          approved_at: string | null;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          problem_id: string;
          ke_number: string;
          title: string;
          description: string;
          known_symptoms: string;
          identified_cause?: string | null;
          workaround: string;
          limitations?: string | null;
          risks?: string | null;
          operational_instructions?: string | null;
          status?: KnownErrorStatus;
          owner_user_id?: string | null;
          approved_by?: string | null;
          approved_at?: string | null;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          title?: string;
          description?: string;
          known_symptoms?: string;
          identified_cause?: string | null;
          workaround?: string;
          limitations?: string | null;
          risks?: string | null;
          operational_instructions?: string | null;
          status?: KnownErrorStatus;
          approved_by?: string | null;
          approved_at?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      problem_actions: {
        Row: {
          id: string;
          organization_id: string;
          problem_id: string;
          title: string;
          description: string | null;
          assigned_user_id: string | null;
          assigned_group: string | null;
          start_date: string | null;
          due_date: string | null;
          priority: IncidentPriority;
          status: ProblemActionStatus;
          result: string | null;
          evidence: string | null;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          problem_id: string;
          title: string;
          description?: string | null;
          assigned_user_id?: string | null;
          assigned_group?: string | null;
          start_date?: string | null;
          due_date?: string | null;
          priority?: IncidentPriority;
          status?: ProblemActionStatus;
          result?: string | null;
          evidence?: string | null;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          status?: ProblemActionStatus;
          result?: string | null;
          evidence?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      problem_activities: {
        Row: {
          id: string;
          organization_id: string;
          problem_id: string;
          activity_type: ProblemActivityType;
          is_internal: boolean;
          body: string;
          author_id: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          problem_id: string;
          activity_type: ProblemActivityType;
          is_internal?: boolean;
          body: string;
          author_id?: string | null;
          created_at?: string;
        };
        Update: never;
        Relationships: [];
      };
      change_categories: {
        Row: {
          id: string;
          organization_id: string | null;
          slug: string;
          name: string;
          is_active: boolean;
          sort_order: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          organization_id?: string | null;
          slug: string;
          name: string;
          is_active?: boolean;
          sort_order?: number;
          created_at?: string;
        };
        Update: { name?: string; is_active?: boolean };
        Relationships: [];
      };
      change_templates: {
        Row: {
          id: string;
          organization_id: string;
          name: string;
          description: string | null;
          category_name: string;
          default_impact: IncidentImpact;
          default_risk_level: ChangeRiskLevel;
          pre_approved_procedure: string;
          default_rollback_plan: string | null;
          is_active: boolean;
          created_by: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          name: string;
          description?: string | null;
          category_name?: string;
          default_impact?: IncidentImpact;
          default_risk_level?: ChangeRiskLevel;
          pre_approved_procedure: string;
          default_rollback_plan?: string | null;
          is_active?: boolean;
          created_by?: string | null;
          created_at?: string;
        };
        Update: { is_active?: boolean };
        Relationships: [];
      };
      change_maintenance_windows: {
        Row: {
          id: string;
          organization_id: string;
          name: string;
          environment: CiEnvironment;
          day_of_week: number | null;
          start_time: string;
          end_time: string;
          is_active: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          name: string;
          environment?: CiEnvironment;
          day_of_week?: number | null;
          start_time: string;
          end_time: string;
          is_active?: boolean;
          created_at?: string;
        };
        Update: { is_active?: boolean };
        Relationships: [];
      };
      changes: {
        Row: {
          id: string;
          organization_id: string;
          change_number: string;
          title: string;
          description: string;
          change_type: ChangeType;
          template_id: string | null;
          reason: string;
          objective: string | null;
          expected_benefits: string | null;
          consequences_if_not_done: string | null;
          business_need: string | null;
          category_id: string | null;
          category_name: string;
          subcategory: string | null;
          affected_service: string | null;
          environment: CiEnvironment;
          priority: IncidentPriority;
          urgency: IncidentUrgency;
          risk_level: ChangeRiskLevel;
          risk_overridden: boolean;
          risk_justification: string | null;
          requester_user_id: string | null;
          requester_name: string;
          assigned_user_id: string | null;
          executor_group: string | null;
          planned_start_at: string | null;
          planned_end_at: string | null;
          actual_start_at: string | null;
          actual_end_at: string | null;
          maintenance_window_id: string | null;
          has_schedule_conflict: boolean;
          status: ChangeStatus;
          hold_reason: string | null;
          failure_reason: string | null;
          asset_id: string | null;
          software_product_id: string | null;
          opened_at: string;
          created_by: string | null;
          updated_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          change_number: string;
          title: string;
          description: string;
          change_type?: ChangeType;
          template_id?: string | null;
          reason: string;
          objective?: string | null;
          expected_benefits?: string | null;
          consequences_if_not_done?: string | null;
          business_need?: string | null;
          category_id?: string | null;
          category_name?: string;
          subcategory?: string | null;
          affected_service?: string | null;
          environment?: CiEnvironment;
          priority?: IncidentPriority;
          urgency?: IncidentUrgency;
          risk_level?: ChangeRiskLevel;
          risk_overridden?: boolean;
          risk_justification?: string | null;
          requester_user_id?: string | null;
          requester_name: string;
          assigned_user_id?: string | null;
          executor_group?: string | null;
          planned_start_at?: string | null;
          planned_end_at?: string | null;
          actual_start_at?: string | null;
          actual_end_at?: string | null;
          maintenance_window_id?: string | null;
          has_schedule_conflict?: boolean;
          status?: ChangeStatus;
          hold_reason?: string | null;
          failure_reason?: string | null;
          asset_id?: string | null;
          software_product_id?: string | null;
          opened_at?: string;
          created_by?: string | null;
          updated_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          title?: string;
          description?: string;
          risk_level?: ChangeRiskLevel;
          risk_overridden?: boolean;
          risk_justification?: string | null;
          assigned_user_id?: string | null;
          executor_group?: string | null;
          planned_start_at?: string | null;
          planned_end_at?: string | null;
          actual_start_at?: string | null;
          actual_end_at?: string | null;
          maintenance_window_id?: string | null;
          has_schedule_conflict?: boolean;
          status?: ChangeStatus;
          hold_reason?: string | null;
          failure_reason?: string | null;
          updated_by?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      change_risk_assessments: {
        Row: {
          id: string;
          organization_id: string;
          change_id: string;
          operational_impact: IncidentImpact;
          financial_impact: IncidentImpact;
          security_impact: IncidentImpact;
          availability_impact: IncidentImpact;
          performance_impact: IncidentImpact;
          affected_cis_count: number;
          dependent_services_count: number;
          affected_users_estimate: number;
          technical_complexity: IncidentImpact;
          downtime_expected: boolean;
          calculated_risk: ChangeRiskLevel;
          contributing_factors: Json;
          assessed_by: string | null;
          updated_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          change_id: string;
          operational_impact?: IncidentImpact;
          financial_impact?: IncidentImpact;
          security_impact?: IncidentImpact;
          availability_impact?: IncidentImpact;
          performance_impact?: IncidentImpact;
          affected_cis_count?: number;
          dependent_services_count?: number;
          affected_users_estimate?: number;
          technical_complexity?: IncidentImpact;
          downtime_expected?: boolean;
          calculated_risk?: ChangeRiskLevel;
          contributing_factors?: Json;
          assessed_by?: string | null;
          updated_at?: string;
        };
        Update: {
          operational_impact?: IncidentImpact;
          financial_impact?: IncidentImpact;
          security_impact?: IncidentImpact;
          availability_impact?: IncidentImpact;
          performance_impact?: IncidentImpact;
          affected_cis_count?: number;
          dependent_services_count?: number;
          affected_users_estimate?: number;
          technical_complexity?: IncidentImpact;
          downtime_expected?: boolean;
          calculated_risk?: ChangeRiskLevel;
          contributing_factors?: Json;
          assessed_by?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      change_tasks: {
        Row: {
          id: string;
          organization_id: string;
          change_id: string;
          step_order: number;
          title: string;
          description: string | null;
          assigned_user_id: string | null;
          executor_group: string | null;
          planned_at: string | null;
          estimated_minutes: number;
          dependencies: string | null;
          success_criteria: string | null;
          evidence: string | null;
          status: ChangeTaskStatus;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          change_id: string;
          step_order?: number;
          title: string;
          description?: string | null;
          assigned_user_id?: string | null;
          executor_group?: string | null;
          planned_at?: string | null;
          estimated_minutes?: number;
          dependencies?: string | null;
          success_criteria?: string | null;
          evidence?: string | null;
          status?: ChangeTaskStatus;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          status?: ChangeTaskStatus;
          evidence?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      change_rollback_plans: {
        Row: {
          id: string;
          organization_id: string;
          change_id: string;
          description: string;
          trigger_conditions: string;
          procedures: string;
          responsible_name: string | null;
          estimated_minutes: number | null;
          success_criteria: string | null;
          dependencies: string | null;
          required_evidence: string | null;
          updated_by: string | null;
          updated_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          change_id: string;
          description: string;
          trigger_conditions: string;
          procedures: string;
          responsible_name?: string | null;
          estimated_minutes?: number | null;
          success_criteria?: string | null;
          dependencies?: string | null;
          required_evidence?: string | null;
          updated_by?: string | null;
          updated_at?: string;
        };
        Update: {
          description?: string;
          trigger_conditions?: string;
          procedures?: string;
          responsible_name?: string | null;
          estimated_minutes?: number | null;
          success_criteria?: string | null;
          dependencies?: string | null;
          required_evidence?: string | null;
          updated_by?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      change_approvals: {
        Row: {
          id: string;
          organization_id: string;
          change_id: string;
          approver_role: ChangeApproverRole;
          approver_user_id: string | null;
          decision: ChangeApprovalDecision;
          comments: string | null;
          decided_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          change_id: string;
          approver_role: ChangeApproverRole;
          approver_user_id?: string | null;
          decision?: ChangeApprovalDecision;
          comments?: string | null;
          decided_at?: string | null;
          created_at?: string;
        };
        Update: {
          approver_user_id?: string | null;
          decision?: ChangeApprovalDecision;
          comments?: string | null;
          decided_at?: string | null;
        };
        Relationships: [];
      };
      change_cab_meetings: {
        Row: {
          id: string;
          organization_id: string;
          change_id: string | null;
          meeting_date: string;
          participants: string;
          discussions: string | null;
          decisions: string;
          justifications: string | null;
          pending_items: string | null;
          recorded_by: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          change_id?: string | null;
          meeting_date: string;
          participants: string;
          discussions?: string | null;
          decisions: string;
          justifications?: string | null;
          pending_items?: string | null;
          recorded_by?: string | null;
          created_at?: string;
        };
        Update: never;
        Relationships: [];
      };
      change_cis: {
        Row: {
          id: string;
          organization_id: string;
          change_id: string;
          ci_id: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          change_id: string;
          ci_id: string;
          created_at?: string;
        };
        Update: never;
        Relationships: [];
      };
      change_incidents: {
        Row: {
          id: string;
          organization_id: string;
          change_id: string;
          incident_id: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          change_id: string;
          incident_id: string;
          created_at?: string;
        };
        Update: never;
        Relationships: [];
      };
      change_problems: {
        Row: {
          id: string;
          organization_id: string;
          change_id: string;
          problem_id: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          change_id: string;
          problem_id: string;
          created_at?: string;
        };
        Update: never;
        Relationships: [];
      };
      change_pir_records: {
        Row: {
          id: string;
          organization_id: string;
          change_id: string;
          outcome: ChangePirOutcome;
          objectives_achieved: boolean;
          plan_deviations: string | null;
          caused_incidents: string | null;
          found_problems: string | null;
          observed_impact: string | null;
          rollback_needed: boolean;
          lessons_learned: string | null;
          recommendations: string | null;
          reviewed_by: string | null;
          reviewed_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          change_id: string;
          outcome: ChangePirOutcome;
          objectives_achieved?: boolean;
          plan_deviations?: string | null;
          caused_incidents?: string | null;
          found_problems?: string | null;
          observed_impact?: string | null;
          rollback_needed?: boolean;
          lessons_learned?: string | null;
          recommendations?: string | null;
          reviewed_by?: string | null;
          reviewed_at?: string;
        };
        Update: {
          outcome?: ChangePirOutcome;
          objectives_achieved?: boolean;
          plan_deviations?: string | null;
          caused_incidents?: string | null;
          found_problems?: string | null;
          observed_impact?: string | null;
          rollback_needed?: boolean;
          lessons_learned?: string | null;
          recommendations?: string | null;
          reviewed_by?: string | null;
          reviewed_at?: string;
        };
        Relationships: [];
      };
      change_activities: {
        Row: {
          id: string;
          organization_id: string;
          change_id: string;
          activity_type: string;
          body: string;
          author_id: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          change_id: string;
          activity_type: string;
          body: string;
          author_id?: string | null;
          created_at?: string;
        };
        Update: never;
        Relationships: [];
      };
      knowledge_categories: {
        Row: {
          id: string;
          organization_id: string | null;
          parent_id: string | null;
          slug: string;
          name: string;
          description: string | null;
          owner_user_id: string | null;
          review_period_days: number;
          is_active: boolean;
          sort_order: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          organization_id?: string | null;
          parent_id?: string | null;
          slug: string;
          name: string;
          description?: string | null;
          owner_user_id?: string | null;
          review_period_days?: number;
          is_active?: boolean;
          sort_order?: number;
          created_at?: string;
        };
        Update: {
          name?: string;
          description?: string | null;
          review_period_days?: number;
          is_active?: boolean;
        };
        Relationships: [];
      };
      knowledge_articles: {
        Row: {
          id: string;
          organization_id: string;
          article_number: string;
          title: string;
          summary: string;
          content: string;
          article_type: KnowledgeArticleType;
          category_id: string | null;
          category_name: string;
          subcategory: string | null;
          tags: string[];
          keywords: string[];
          target_audience: string | null;
          access_level: KnowledgeAccessLevel;
          allowed_roles: string[];
          affected_service: string | null;
          ci_id: string | null;
          asset_id: string | null;
          software_product_id: string | null;
          status: KnowledgeArticleStatus;
          current_version: number;
          author_id: string | null;
          reviewer_id: string | null;
          approver_id: string | null;
          review_owner_id: string | null;
          published_at: string | null;
          last_reviewed_at: string | null;
          next_review_at: string | null;
          expires_at: string | null;
          views_count: number;
          helpful_count: number;
          not_helpful_count: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          article_number: string;
          title: string;
          summary: string;
          content: string;
          article_type?: KnowledgeArticleType;
          category_id?: string | null;
          category_name?: string;
          subcategory?: string | null;
          tags?: string[];
          keywords?: string[];
          target_audience?: string | null;
          access_level?: KnowledgeAccessLevel;
          allowed_roles?: string[];
          affected_service?: string | null;
          ci_id?: string | null;
          asset_id?: string | null;
          software_product_id?: string | null;
          status?: KnowledgeArticleStatus;
          current_version?: number;
          author_id?: string | null;
          reviewer_id?: string | null;
          approver_id?: string | null;
          review_owner_id?: string | null;
          published_at?: string | null;
          last_reviewed_at?: string | null;
          next_review_at?: string | null;
          expires_at?: string | null;
          views_count?: number;
          helpful_count?: number;
          not_helpful_count?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          title?: string;
          summary?: string;
          content?: string;
          article_type?: KnowledgeArticleType;
          category_id?: string | null;
          category_name?: string;
          subcategory?: string | null;
          tags?: string[];
          keywords?: string[];
          access_level?: KnowledgeAccessLevel;
          allowed_roles?: string[];
          affected_service?: string | null;
          status?: KnowledgeArticleStatus;
          current_version?: number;
          reviewer_id?: string | null;
          approver_id?: string | null;
          published_at?: string | null;
          last_reviewed_at?: string | null;
          next_review_at?: string | null;
          expires_at?: string | null;
          views_count?: number;
          helpful_count?: number;
          not_helpful_count?: number;
          updated_at?: string;
        };
        Relationships: [];
      };
      knowledge_article_versions: {
        Row: {
          id: string;
          organization_id: string;
          article_id: string;
          version_number: number;
          title: string;
          summary: string;
          content: string;
          change_reason: string | null;
          review_status: string;
          author_id: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          article_id: string;
          version_number: number;
          title: string;
          summary: string;
          content: string;
          change_reason?: string | null;
          review_status?: string;
          author_id?: string | null;
          created_at?: string;
        };
        Update: never;
        Relationships: [];
      };
      knowledge_reviews: {
        Row: {
          id: string;
          organization_id: string;
          article_id: string;
          version_number: number;
          action: KnowledgeReviewAction;
          comments: string | null;
          actor_id: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          article_id: string;
          version_number: number;
          action: KnowledgeReviewAction;
          comments?: string | null;
          actor_id?: string | null;
          created_at?: string;
        };
        Update: never;
        Relationships: [];
      };
      knowledge_relationships: {
        Row: {
          id: string;
          organization_id: string;
          article_id: string;
          entity_type: KnowledgeRelationEntityType;
          entity_id: string;
          notes: string | null;
          created_by: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          article_id: string;
          entity_type: KnowledgeRelationEntityType;
          entity_id: string;
          notes?: string | null;
          created_by?: string | null;
          created_at?: string;
        };
        Update: never;
        Relationships: [];
      };
      knowledge_feedback: {
        Row: {
          id: string;
          organization_id: string;
          article_id: string;
          version_number: number;
          user_id: string;
          is_helpful: boolean;
          comment: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          article_id: string;
          version_number?: number;
          user_id: string;
          is_helpful: boolean;
          comment?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          is_helpful?: boolean;
          comment?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      knowledge_favorites: {
        Row: {
          id: string;
          organization_id: string;
          article_id: string;
          user_id: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          article_id: string;
          user_id: string;
          created_at?: string;
        };
        Update: never;
        Relationships: [];
      };
      knowledge_views: {
        Row: {
          id: string;
          organization_id: string;
          article_id: string;
          user_id: string;
          viewed_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          article_id: string;
          user_id: string;
          viewed_at?: string;
        };
        Update: never;
        Relationships: [];
      };
      help_categories: {
        Row: {
          id: string;
          organization_id: string | null;
          slug: string;
          name: string;
          description: string;
          icon: string;
          sort_order: number;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          organization_id?: string | null;
          slug: string;
          name: string;
          description?: string;
          icon?: string;
          sort_order?: number;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          name?: string;
          description?: string;
          icon?: string;
          sort_order?: number;
          is_active?: boolean;
          updated_at?: string;
        };
        Relationships: [];
      };
      help_articles: {
        Row: {
          id: string;
          organization_id: string | null;
          category_id: string | null;
          category_slug: string;
          slug: string;
          title: string;
          quick_answer: string;
          purpose: string;
          when_to_use: string;
          prerequisites: string;
          steps: Json;
          how_to_verify: string;
          common_issues: Json;
          important_tip: string;
          keywords: string[];
          related_slugs: string[];
          scope: "global_public" | "org_public" | "org_internal";
          status: "draft" | "published" | "archived";
          sort_order: number;
          helpful_count: number;
          not_helpful_count: number;
          author_id: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          organization_id?: string | null;
          category_id?: string | null;
          category_slug: string;
          slug: string;
          title: string;
          quick_answer: string;
          purpose?: string;
          when_to_use?: string;
          prerequisites?: string;
          steps?: Json;
          how_to_verify?: string;
          common_issues?: Json;
          important_tip?: string;
          keywords?: string[];
          related_slugs?: string[];
          scope?: "global_public" | "org_public" | "org_internal";
          status?: "draft" | "published" | "archived";
          sort_order?: number;
          helpful_count?: number;
          not_helpful_count?: number;
          author_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          category_id?: string | null;
          category_slug?: string;
          title?: string;
          quick_answer?: string;
          purpose?: string;
          when_to_use?: string;
          prerequisites?: string;
          steps?: Json;
          how_to_verify?: string;
          common_issues?: Json;
          important_tip?: string;
          keywords?: string[];
          related_slugs?: string[];
          scope?: "global_public" | "org_public" | "org_internal";
          status?: "draft" | "published" | "archived";
          sort_order?: number;
          helpful_count?: number;
          not_helpful_count?: number;
          updated_at?: string;
        };
        Relationships: [];
      };
      help_article_feedback: {
        Row: {
          id: string;
          article_slug: string;
          article_id: string | null;
          organization_id: string;
          user_id: string;
          is_helpful: boolean;
          comment: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          article_slug: string;
          article_id?: string | null;
          organization_id: string;
          user_id: string;
          is_helpful: boolean;
          comment?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          is_helpful?: boolean;
          comment?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      report_configurations: {
        Row: {
          id: string;
          organization_id: string;
          name: string;
          description: string | null;
          source_module: ReportSourceModule;
          selected_fields: string[];
          filters: Json;
          group_by: string | null;
          sort_by: string | null;
          visualization: ReportVisualization;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          name: string;
          description?: string | null;
          source_module: ReportSourceModule;
          selected_fields?: string[];
          filters?: Json;
          group_by?: string | null;
          sort_by?: string | null;
          visualization?: ReportVisualization;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          name?: string;
          description?: string | null;
          selected_fields?: string[];
          filters?: Json;
          group_by?: string | null;
          sort_by?: string | null;
          visualization?: ReportVisualization;
          updated_at?: string;
        };
        Relationships: [];
      };
      report_schedules: {
        Row: {
          id: string;
          organization_id: string;
          configuration_id: string | null;
          name: string;
          report_key: string;
          frequency: ReportScheduleFrequency;
          export_format: "csv";
          recipients: string[];
          filters: Json;
          is_active: boolean;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          configuration_id?: string | null;
          name: string;
          report_key: string;
          frequency: ReportScheduleFrequency;
          export_format?: "csv";
          recipients?: string[];
          filters?: Json;
          is_active?: boolean;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: { is_active?: boolean; updated_at?: string };
        Relationships: [];
      };
      report_execution_history: {
        Row: {
          id: string;
          organization_id: string;
          report_key: string;
          report_name: string;
          source_module: string;
          export_format: "view" | "csv";
          filters: Json;
          row_count: number;
          status: "completed" | "failed";
          error_message: string | null;
          executed_by: string | null;
          executed_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          report_key: string;
          report_name: string;
          source_module: string;
          export_format?: "view" | "csv";
          filters?: Json;
          row_count?: number;
          status?: "completed" | "failed";
          error_message?: string | null;
          executed_by?: string | null;
          executed_at?: string;
        };
        Update: never;
        Relationships: [];
      };
      service_categories: {
        Row: {
          id: string;
          organization_id: string | null;
          slug: string;
          name: string;
          description: string | null;
          is_active: boolean;
          sort_order: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          organization_id?: string | null;
          slug: string;
          name: string;
          description?: string | null;
          is_active?: boolean;
          sort_order?: number;
          created_at?: string;
        };
        Update: { name?: string; description?: string | null; is_active?: boolean };
        Relationships: [];
      };
      service_catalog_items: {
        Row: {
          id: string;
          organization_id: string;
          service_code: string;
          name: string;
          short_description: string;
          detailed_description: string | null;
          category_id: string | null;
          category_name: string;
          subcategory: string | null;
          service_scope: ServiceScope;
          target_audience: string;
          business_area: string | null;
          business_value: string | null;
          criticality: CiCriticality;
          status: ServiceCatalogStatus;
          service_owner_id: string | null;
          technical_owner_id: string | null;
          business_owner_name: string | null;
          support_team: string | null;
          support_channel: string | null;
          operation_hours: string | null;
          support_hours: string | null;
          maintenance_window: string | null;
          configured_availability: string | null;
          procedures_notes: string | null;
          documentation_url: string | null;
          notes: string | null;
          ci_id: string | null;
          published_at: string | null;
          created_by: string | null;
          updated_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          service_code: string;
          name: string;
          short_description: string;
          detailed_description?: string | null;
          category_id?: string | null;
          category_name?: string;
          subcategory?: string | null;
          service_scope?: ServiceScope;
          target_audience?: string;
          business_area?: string | null;
          business_value?: string | null;
          criticality?: CiCriticality;
          status?: ServiceCatalogStatus;
          service_owner_id?: string | null;
          technical_owner_id?: string | null;
          business_owner_name?: string | null;
          support_team?: string | null;
          support_channel?: string | null;
          operation_hours?: string | null;
          support_hours?: string | null;
          maintenance_window?: string | null;
          configured_availability?: string | null;
          procedures_notes?: string | null;
          documentation_url?: string | null;
          notes?: string | null;
          ci_id?: string | null;
          published_at?: string | null;
          created_by?: string | null;
          updated_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          name?: string;
          short_description?: string;
          detailed_description?: string | null;
          category_id?: string | null;
          category_name?: string;
          subcategory?: string | null;
          service_scope?: ServiceScope;
          target_audience?: string;
          business_area?: string | null;
          business_value?: string | null;
          criticality?: CiCriticality;
          status?: ServiceCatalogStatus;
          service_owner_id?: string | null;
          technical_owner_id?: string | null;
          business_owner_name?: string | null;
          support_team?: string | null;
          support_channel?: string | null;
          operation_hours?: string | null;
          support_hours?: string | null;
          maintenance_window?: string | null;
          configured_availability?: string | null;
          procedures_notes?: string | null;
          documentation_url?: string | null;
          notes?: string | null;
          ci_id?: string | null;
          published_at?: string | null;
          updated_by?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      service_offerings: {
        Row: {
          id: string;
          organization_id: string;
          service_id: string;
          name: string;
          description: string | null;
          eligible_audience: string | null;
          service_conditions: string | null;
          support_hours: string | null;
          informed_availability: string | null;
          criticality: CiCriticality;
          support_info: string | null;
          support_channel: string | null;
          sla_policy_id: string | null;
          status: ServiceOfferingStatus;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          service_id: string;
          name: string;
          description?: string | null;
          eligible_audience?: string | null;
          service_conditions?: string | null;
          support_hours?: string | null;
          informed_availability?: string | null;
          criticality?: CiCriticality;
          support_info?: string | null;
          support_channel?: string | null;
          sla_policy_id?: string | null;
          status?: ServiceOfferingStatus;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          name?: string;
          description?: string | null;
          status?: ServiceOfferingStatus;
          updated_at?: string;
        };
        Relationships: [];
      };
      service_catalog_history: {
        Row: {
          id: string;
          organization_id: string;
          service_id: string;
          previous_status: string | null;
          new_status: string;
          notes: string | null;
          actor_id: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          service_id: string;
          previous_status?: string | null;
          new_status: string;
          notes?: string | null;
          actor_id?: string | null;
          created_at?: string;
        };
        Update: never;
        Relationships: [];
      };
      agent_activation_tokens: {
        Row: {
          id: string;
          organization_id: string;
          token_hash: string;
          token_prefix: string;
          label: string;
          expires_at: string;
          max_uses: number;
          uses_count: number;
          revoked_at: string | null;
          created_by: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          token_hash: string;
          token_prefix: string;
          label: string;
          expires_at: string;
          max_uses?: number;
          uses_count?: number;
          revoked_at?: string | null;
          created_by?: string | null;
          created_at?: string;
        };
        Update: {
          uses_count?: number;
          revoked_at?: string | null;
        };
        Relationships: [];
      };
      endpoint_agents: {
        Row: {
          id: string;
          organization_id: string;
          agent_identifier: string;
          hostname: string;
          os_name: string;
          os_version: string | null;
          architecture: string | null;
          agent_version: string;
          status: EndpointAgentStatus;
          credential_hash: string;
          activation_token_id: string | null;
          activated_at: string;
          activated_by: string | null;
          last_seen_at: string | null;
          last_collection_at: string | null;
          last_collection_status: string | null;
          last_error: string | null;
          matched_ci_id: string | null;
          matched_asset_id: string | null;
          collection_interval_minutes: number;
          collect_hardware: boolean;
          collect_network: boolean;
          collect_software: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          agent_identifier: string;
          hostname: string;
          os_name: string;
          os_version?: string | null;
          architecture?: string | null;
          agent_version?: string;
          status?: EndpointAgentStatus;
          credential_hash: string;
          activation_token_id?: string | null;
          activated_at?: string;
          activated_by?: string | null;
          last_seen_at?: string | null;
          last_collection_at?: string | null;
          last_collection_status?: string | null;
          last_error?: string | null;
          matched_ci_id?: string | null;
          matched_asset_id?: string | null;
          collection_interval_minutes?: number;
          collect_hardware?: boolean;
          collect_network?: boolean;
          collect_software?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          hostname?: string;
          os_name?: string;
          os_version?: string | null;
          architecture?: string | null;
          agent_version?: string;
          status?: EndpointAgentStatus;
          credential_hash?: string;
          last_seen_at?: string | null;
          last_collection_at?: string | null;
          last_collection_status?: string | null;
          last_error?: string | null;
          matched_ci_id?: string | null;
          matched_asset_id?: string | null;
          collection_interval_minutes?: number;
          collect_hardware?: boolean;
          collect_network?: boolean;
          collect_software?: boolean;
          updated_at?: string;
        };
        Relationships: [];
      };
      agent_nonces: {
        Row: {
          id: string;
          agent_id: string;
          nonce_hash: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          agent_id: string;
          nonce_hash: string;
          created_at?: string;
        };
        Update: never;
        Relationships: [];
      };
      platform_settings: {
        Row: {
          id: string;
          platform_display_name: string;
          default_language: string;
          default_date_format: string;
          default_time_format: "24h" | "12h";
          default_timezone: string;
          presentation_preferences: Json;
          operational_settings: Json;
          default_org_preferences: Json;
          initialized_at: string | null;
          initialized_by: string | null;
          updated_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          platform_display_name?: string;
          default_language?: string;
          default_date_format?: string;
          default_time_format?: "24h" | "12h";
          default_timezone?: string;
          presentation_preferences?: Json;
          operational_settings?: Json;
          default_org_preferences?: Json;
          initialized_at?: string | null;
          initialized_by?: string | null;
          updated_by?: string | null;
        };
        Update: {
          platform_display_name?: string;
          default_language?: string;
          default_date_format?: string;
          default_time_format?: "24h" | "12h";
          default_timezone?: string;
          presentation_preferences?: Json;
          operational_settings?: Json;
          default_org_preferences?: Json;
          initialized_at?: string | null;
          initialized_by?: string | null;
          updated_by?: string | null;
        };
        Relationships: [];
      };
      sla_calendars: {
        Row: {
          id: string;
          organization_id: string;
          name: string;
          description: string | null;
          timezone: string;
          business_days: number[];
          start_hour: number;
          end_hour: number;
          lunch_break: Json | null;
          holidays: Json;
          exceptions: Json;
          is_active: boolean;
          created_by: string | null;
          updated_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          name: string;
          description?: string | null;
          timezone?: string;
          business_days?: number[];
          start_hour?: number;
          end_hour?: number;
          lunch_break?: Json | null;
          holidays?: Json;
          exceptions?: Json;
          is_active?: boolean;
          created_by?: string | null;
          updated_by?: string | null;
        };
        Update: {
          name?: string;
          description?: string | null;
          timezone?: string;
          business_days?: number[];
          start_hour?: number;
          end_hour?: number;
          lunch_break?: Json | null;
          holidays?: Json;
          exceptions?: Json;
          is_active?: boolean;
          updated_by?: string | null;
        };
        Relationships: [];
      };
      notification_preferences: {
        Row: {
          id: string;
          organization_id: string;
          user_id: string | null;
          in_app_enabled: boolean;
          email_enabled: boolean;
          events: Json;
          updated_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          user_id?: string | null;
          in_app_enabled?: boolean;
          email_enabled?: boolean;
          events?: Json;
          updated_by?: string | null;
        };
        Update: {
          in_app_enabled?: boolean;
          email_enabled?: boolean;
          events?: Json;
          updated_by?: string | null;
        };
        Relationships: [];
      };
      organization_api_keys: {
        Row: {
          id: string;
          organization_id: string;
          name: string;
          description: string | null;
          key_prefix: string;
          key_hash: string;
          scopes: string[];
          expires_at: string | null;
          last_used_at: string | null;
          revoked_at: string | null;
          created_by: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          name: string;
          description?: string | null;
          key_prefix: string;
          key_hash: string;
          scopes?: string[];
          expires_at?: string | null;
          created_by?: string | null;
        };
        Update: {
          last_used_at?: string | null;
          revoked_at?: string | null;
        };
        Relationships: [];
      };
      organization_webhooks: {
        Row: {
          id: string;
          organization_id: string;
          name: string;
          description: string | null;
          endpoint_url: string;
          events: string[];
          secret_hash: string;
          secret_prefix: string;
          signing_secret_enc: string;
          is_active: boolean;
          created_by: string | null;
          updated_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          name: string;
          description?: string | null;
          endpoint_url: string;
          events?: string[];
          secret_hash: string;
          secret_prefix: string;
          signing_secret_enc: string;
          is_active?: boolean;
          created_by?: string | null;
          updated_by?: string | null;
        };
        Update: {
          name?: string;
          description?: string | null;
          endpoint_url?: string;
          events?: string[];
          is_active?: boolean;
          updated_by?: string | null;
        };
        Relationships: [];
      };
      organization_webhook_deliveries: {
        Row: {
          id: string;
          organization_id: string;
          webhook_id: string;
          event_type: string;
          status: "success" | "failed";
          http_status: number | null;
          error_message: string | null;
          duration_ms: number | null;
          payload_preview: Json;
          created_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          webhook_id: string;
          event_type: string;
          status: "success" | "failed";
          http_status?: number | null;
          error_message?: string | null;
          duration_ms?: number | null;
          payload_preview?: Json;
        };
        Update: never;
        Relationships: [];
      };
      ai_provider_settings: {
        Row: {
          id: string;
          organization_id: string | null;
          provider: "gemini" | "openai";
          model: string;
          is_active: boolean;
          is_default: boolean;
          preferences: Json;
          updated_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          organization_id?: string | null;
          provider: "gemini" | "openai";
          model: string;
          is_active?: boolean;
          is_default?: boolean;
          preferences?: Json;
          updated_by?: string | null;
        };
        Update: {
          model?: string;
          is_active?: boolean;
          is_default?: boolean;
          preferences?: Json;
          updated_by?: string | null;
        };
        Relationships: [];
      };
      ai_provider_credentials: {
        Row: {
          id: string;
          organization_id: string | null;
          provider: "gemini" | "openai";
          key_prefix: string;
          encrypted_api_key: string;
          updated_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          organization_id?: string | null;
          provider: "gemini" | "openai";
          key_prefix: string;
          encrypted_api_key: string;
          updated_by?: string | null;
        };
        Update: {
          key_prefix?: string;
          encrypted_api_key?: string;
          updated_by?: string | null;
        };
        Relationships: [];
      };
      ai_provider_health: {
        Row: {
          id: string;
          organization_id: string | null;
          provider: "gemini" | "openai";
          model: string;
          status: "connected" | "unavailable" | "unconfigured" | "disabled" | "error";
          latency_ms: number | null;
          last_checked_at: string;
          last_error: string | null;
        };
        Insert: {
          id?: string;
          organization_id?: string | null;
          provider: "gemini" | "openai";
          model: string;
          status: "connected" | "unavailable" | "unconfigured" | "disabled" | "error";
          latency_ms?: number | null;
          last_checked_at?: string;
          last_error?: string | null;
        };
        Update: {
          model?: string;
          status?: "connected" | "unavailable" | "unconfigured" | "disabled" | "error";
          latency_ms?: number | null;
          last_checked_at?: string;
          last_error?: string | null;
        };
        Relationships: [];
      };
      ai_pricing_rates: {
        Row: {
          id: string;
          provider: "gemini" | "openai";
          model_pattern: string;
          input_cost_per_1m_usd: number | null;
          output_cost_per_1m_usd: number | null;
          cache_cost_per_1m_usd: number | null;
          source_note: string | null;
          is_active: boolean;
          updated_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          provider: "gemini" | "openai";
          model_pattern: string;
          input_cost_per_1m_usd?: number | null;
          output_cost_per_1m_usd?: number | null;
          cache_cost_per_1m_usd?: number | null;
          source_note?: string | null;
          is_active?: boolean;
          updated_by?: string | null;
        };
        Update: {
          input_cost_per_1m_usd?: number | null;
          output_cost_per_1m_usd?: number | null;
          cache_cost_per_1m_usd?: number | null;
          source_note?: string | null;
          is_active?: boolean;
          updated_by?: string | null;
        };
        Relationships: [];
      };
      ai_usage_limits: {
        Row: {
          id: string;
          organization_id: string | null;
          monthly_token_limit: number;
          daily_token_limit: number | null;
          per_request_token_limit: number;
          per_user_daily_token_limit: number | null;
          alert_threshold_percent: number;
          block_on_limit: boolean;
          allowed_providers: string[] | null;
          allowed_models: string[] | null;
          max_requests_per_day: number | null;
          max_concurrent_operations: number;
          max_context_tokens: number;
          retention_days_conversations: number;
          retention_days_usage_records: number;
          updated_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          organization_id?: string | null;
          monthly_token_limit?: number;
          daily_token_limit?: number | null;
          per_request_token_limit?: number;
          per_user_daily_token_limit?: number | null;
          alert_threshold_percent?: number;
          block_on_limit?: boolean;
          allowed_providers?: string[] | null;
          allowed_models?: string[] | null;
          max_requests_per_day?: number | null;
          max_concurrent_operations?: number;
          max_context_tokens?: number;
          retention_days_conversations?: number;
          retention_days_usage_records?: number;
          updated_by?: string | null;
        };
        Update: {
          monthly_token_limit?: number;
          daily_token_limit?: number | null;
          per_request_token_limit?: number;
          per_user_daily_token_limit?: number | null;
          alert_threshold_percent?: number;
          block_on_limit?: boolean;
          allowed_providers?: string[] | null;
          allowed_models?: string[] | null;
          max_requests_per_day?: number | null;
          max_concurrent_operations?: number;
          max_context_tokens?: number;
          retention_days_conversations?: number;
          retention_days_usage_records?: number;
          updated_by?: string | null;
        };
        Relationships: [];
      };
      ai_governance_alerts: {
        Row: {
          id: string;
          organization_id: string | null;
          alert_type: string;
          severity: "info" | "warning" | "critical";
          title: string;
          description: string;
          provider: string | null;
          model: string | null;
          metadata: Json;
          status: "open" | "acknowledged" | "resolved";
          acknowledged_by: string | null;
          acknowledged_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          organization_id?: string | null;
          alert_type: string;
          severity: "info" | "warning" | "critical";
          title: string;
          description: string;
          provider?: string | null;
          model?: string | null;
          metadata?: Json;
          status?: "open" | "acknowledged" | "resolved";
          acknowledged_by?: string | null;
          acknowledged_at?: string | null;
        };
        Update: {
          status?: "open" | "acknowledged" | "resolved";
          acknowledged_by?: string | null;
          acknowledged_at?: string | null;
        };
        Relationships: [];
      };
      ai_message_feedback: {
        Row: {
          id: string;
          organization_id: string;
          message_id: string;
          user_id: string;
          rating: "positive" | "negative";
          comment: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          message_id: string;
          user_id: string;
          rating: "positive" | "negative";
          comment?: string | null;
        };
        Update: {
          rating?: "positive" | "negative";
          comment?: string | null;
        };
        Relationships: [];
      };
      ai_usage_records: {
        Row: {
          id: string;
          organization_id: string;
          user_id: string | null;
          request_id: string;
          provider: "gemini" | "openai";
          model: string;
          operation_type: string;
          input_tokens: number;
          output_tokens: number;
          cached_tokens: number;
          total_tokens: number;
          token_accounting_source: "provider_reported" | "internal_estimate";
          estimated_cost_usd: number | null;
          status: "reserved" | "completed" | "failed" | "blocked";
          latency_ms: number | null;
          error_code: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          user_id?: string | null;
          request_id: string;
          provider: "gemini" | "openai";
          model: string;
          operation_type: string;
          input_tokens?: number;
          output_tokens?: number;
          cached_tokens?: number;
          total_tokens?: number;
          token_accounting_source?: "provider_reported" | "internal_estimate";
          estimated_cost_usd?: number | null;
          status?: "reserved" | "completed" | "failed" | "blocked";
          latency_ms?: number | null;
          error_code?: string | null;
        };
        Update: {
          input_tokens?: number;
          output_tokens?: number;
          cached_tokens?: number;
          total_tokens?: number;
          token_accounting_source?: "provider_reported" | "internal_estimate";
          estimated_cost_usd?: number | null;
          status?: "reserved" | "completed" | "failed" | "blocked";
          latency_ms?: number | null;
          error_code?: string | null;
        };
        Relationships: [];
      };
      ai_authorized_users: {
        Row: {
          id: string;
          organization_id: string;
          user_id: string;
          can_use_assistant: boolean;
          can_confirm_operations: boolean;
          granted_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          user_id: string;
          can_use_assistant?: boolean;
          can_confirm_operations?: boolean;
          granted_by?: string | null;
        };
        Update: {
          can_use_assistant?: boolean;
          can_confirm_operations?: boolean;
          granted_by?: string | null;
        };
        Relationships: [];
      };
      ai_conversations: {
        Row: {
          id: string;
          organization_id: string;
          user_id: string;
          title: string;
          provider: "gemini" | "openai" | null;
          model: string | null;
          last_message_at: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          user_id: string;
          title?: string;
          provider?: "gemini" | "openai" | null;
          model?: string | null;
          last_message_at?: string;
        };
        Update: {
          title?: string;
          provider?: "gemini" | "openai" | null;
          model?: string | null;
          last_message_at?: string;
        };
        Relationships: [];
      };
      ai_messages: {
        Row: {
          id: string;
          conversation_id: string;
          organization_id: string;
          user_id: string;
          role: "user" | "assistant";
          content: string;
          provider: "gemini" | "openai" | null;
          model: string | null;
          input_tokens: number;
          output_tokens: number;
          total_tokens: number;
          error_message: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          conversation_id: string;
          organization_id: string;
          user_id: string;
          role: "user" | "assistant";
          content: string;
          provider?: "gemini" | "openai" | null;
          model?: string | null;
          input_tokens?: number;
          output_tokens?: number;
          total_tokens?: number;
          error_message?: string | null;
        };
        Update: never;
        Relationships: [];
      };
      ai_pending_operations: {
        Row: {
          id: string;
          organization_id: string;
          user_id: string;
          conversation_id: string | null;
          module: string;
          operation_type: string;
          operation_label: string;
          target_record_id: string | null;
          target_record_label: string | null;
          current_values: Json | null;
          proposed_payload: Json;
          payload_hash: string;
          preview_summary: Json;
          status:
            | "pending_confirmation"
            | "confirmed"
            | "cancelled"
            | "expired"
            | "executing"
            | "completed"
            | "failed";
          expires_at: string;
          confirmed_at: string | null;
          executed_at: string | null;
          result_record_id: string | null;
          result_href: string | null;
          result_message: string | null;
          error_message: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          user_id: string;
          conversation_id?: string | null;
          module: string;
          operation_type: string;
          operation_label: string;
          target_record_id?: string | null;
          target_record_label?: string | null;
          current_values?: Json | null;
          proposed_payload: Json;
          payload_hash: string;
          preview_summary?: Json;
          status?:
            | "pending_confirmation"
            | "confirmed"
            | "cancelled"
            | "expired"
            | "executing"
            | "completed"
            | "failed";
          expires_at: string;
        };
        Update: {
          status?:
            | "pending_confirmation"
            | "confirmed"
            | "cancelled"
            | "expired"
            | "executing"
            | "completed"
            | "failed";
          confirmed_at?: string | null;
          executed_at?: string | null;
          result_record_id?: string | null;
          result_href?: string | null;
          result_message?: string | null;
          error_message?: string | null;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      claim_ai_pending_operation: {
        Args: {
          p_op_id: string;
          p_org_id: string;
          p_user_id: string;
          p_expected_hash: string;
        };
        Returns: Array<{
          claimed: boolean;
          reason: string;
          module: string | null;
          operation_type: string | null;
          target_record_id: string | null;
          proposed_payload: Json | null;
        }>;
      };
      reserve_ai_usage_quota: {
        Args: {
          p_org_id: string;
          p_user_id: string;
          p_request_id: string;
          p_provider: string;
          p_model: string;
          p_operation_type: string;
          p_estimated_tokens: number;
        };
        Returns: Array<{
          allowed: boolean;
          reason: string;
          record_id: string | null;
          monthly_used: number;
          monthly_limit: number;
        }>;
      };
      is_platform_admin: {
        Args: Record<string, never>;
        Returns: boolean;
      };
      is_organization_member: {
        Args: { p_org_id: string };
        Returns: boolean;
      };
      has_organization_role: {
        Args: { p_org_id: string; p_roles: string[] };
        Returns: boolean;
      };
      shares_organization_with: {
        Args: { p_other_user_id: string };
        Returns: boolean;
      };
      accept_organization_invitation: {
        Args: { p_token_hash: string };
        Returns: string;
      };
      create_organization_with_owner: {
        Args: {
          p_name: string;
          p_slug: string;
          p_legal_name?: string | null;
          p_tax_id?: string | null;
          p_email?: string | null;
          p_phone?: string | null;
          p_website?: string | null;
          p_address?: string | null;
          p_city?: string | null;
          p_state?: string | null;
          p_country?: string | null;
          p_status?: string;
        };
        Returns: string;
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}
