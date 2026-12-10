import {
  ActivityItem,
  AssetDistributionItem,
  IncidentTrendPoint,
  InfrastructureAlert,
  KpiStat,
  ModulePlaceholderInfo,
  NotificationItem,
} from "@/types";

export const DEMO_USER = {
  name: "Mariana Silva",
  role: "Arquiteta de Infraestrutura",
  email: "mariana.silva@demo-corp.local",
  organization: "Organização Demo (Fictícia)",
  initials: "MS",
};

export const DEMO_KPI_STATS: KpiStat[] = [
  {
    id: "total-assets",
    label: "Total de ativos",
    value: "1.284",
    change: "+4,2%",
    trend: "up",
    subtitle: "Últimos 30 dias (fictício)",
    icon: "HardDrive",
    accent: "primary",
  },
  {
    id: "servers",
    label: "Servidores",
    value: "342",
    change: "99,4% online",
    trend: "up",
    subtitle: "Físicos, VMs e Cloud",
    icon: "Server",
    accent: "info",
  },
  {
    id: "open-incidents",
    label: "Incidentes abertos",
    value: "14",
    change: "-18%",
    trend: "down",
    subtitle: "3 de alta prioridade",
    icon: "AlertTriangle",
    accent: "warning",
  },
  {
    id: "registered-services",
    label: "Serviços cadastrados",
    value: "68",
    change: "+3 novos",
    trend: "up",
    subtitle: "Catálogo ITSM ativo",
    icon: "Layers",
    accent: "secondary",
  },
];

export const DEMO_ASSET_DISTRIBUTION: AssetDistributionItem[] = [
  { category: "Servidores Virtuais (VMs)", count: 248, percentage: 38, color: "#2196F3" },
  { category: "Estações de Trabalho", count: 492, percentage: 31, color: "#64B5F6" },
  { category: "Equipamentos de Rede", count: 186, percentage: 15, color: "#1976D2" },
  { category: "Servidores Físicos", count: 94, percentage: 9, color: "#90CAF9" },
  { category: "Bancos de Dados & Storage", count: 264, percentage: 7, color: "#42A5F5" },
];

export const DEMO_INCIDENT_TREND: IncidentTrendPoint[] = [
  { day: "Seg", abertos: 9, resolvidos: 7 },
  { day: "Ter", abertos: 12, resolvidos: 10 },
  { day: "Qua", abertos: 8, resolvidos: 11 },
  { day: "Qui", abertos: 15, resolvidos: 13 },
  { day: "Sex", abertos: 11, resolvidos: 14 },
  { day: "Sáb", abertos: 4, resolvidos: 6 },
  { day: "Dom", abertos: 3, resolvidos: 5 },
];

export const DEMO_RECENT_ACTIVITIES: ActivityItem[] = [
  {
    id: "act-1",
    title: "Servidor de aplicação atualizado no CMDB",
    description: "Memória RAM ajustada de 32 GB para 64 GB após manutenção programada.",
    actor: "Carlos Eduardo",
    timestamp: "Há 12 minutos",
    type: "cmdb",
    targetCode: "CI-SRV-0412",
  },
  {
    id: "act-2",
    title: "Incidente de latência em gateway registrado",
    description: "Aumento de tempo de resposta detectado no cluster regional sul.",
    actor: "Ana Paula",
    timestamp: "Há 38 minutos",
    type: "incident",
    targetCode: "INC-2026-089",
  },
  {
    id: "act-3",
    title: "Janela de mudança aprovada",
    description: "Atualização de firmware nos switches core da matriz agendada.",
    actor: "Rafael Mendes",
    timestamp: "Há 2 horas",
    type: "change",
    targetCode: "CHG-2026-034",
  },
  {
    id: "act-4",
    title: "Varredura demonstrativa de rede concluída",
    description: "12 novos dispositivos identificados na sub-rede corporativa fictícia.",
    actor: "Sistema (Demo)",
    timestamp: "Há 4 horas",
    type: "discovery",
    targetCode: "DSC-0019",
  },
  {
    id: "act-5",
    title: "Serviço de ERP vinculado a dependências",
    description: "Mapeamento de relacionamento com 4 instâncias de banco de dados.",
    actor: "Mariana Silva",
    timestamp: "Ontem, 17:40",
    type: "service",
    targetCode: "SRV-ERP-01",
  },
];

export const DEMO_INFRA_ALERTS: InfrastructureAlert[] = [
  {
    id: "al-1",
    title: "Uso elevado de CPU no nó de aplicação",
    resource: "app-prod-demo-03",
    severity: "critical",
    timestamp: "Há 8 min",
    metric: "92% CPU",
  },
  {
    id: "al-2",
    title: "Capacidade de armazenamento próxima do limite",
    resource: "san-storage-demo-01",
    severity: "warning",
    timestamp: "Há 27 min",
    metric: "84% ocupado",
  },
  {
    id: "al-3",
    title: "Certificado TLS expira em 14 dias",
    resource: "portal-cliente.demo.local",
    severity: "warning",
    timestamp: "Há 1 hora",
    metric: "14 dias",
  },
  {
    id: "al-4",
    title: "Backup incremental concluído com sucesso",
    resource: "db-cluster-demo-02",
    severity: "info",
    timestamp: "Há 3 horas",
    metric: "100% íntegro",
  },
];

export const DEMO_NOTIFICATIONS: NotificationItem[] = [
  {
    id: "notif-1",
    title: "3 alertas de infraestrutura aguardam revisão (demo)",
    time: "Agora",
    unread: true,
  },
  {
    id: "notif-2",
    title: "Mudança CHG-2026-034 aprovada para janela noturna",
    time: "Há 2h",
    unread: true,
  },
  {
    id: "notif-3",
    title: "Relatório semanal demonstrativo disponível",
    time: "Ontem",
    unread: false,
  },
];

export const MODULE_PLACEHOLDERS: Record<string, ModulePlaceholderInfo> = {
  cmdb: {
    slug: "cmdb",
    title: "CMDB — Banco de Dados de Gerenciamento de Configuração",
    subtitle: "Mapeamento de Itens de Configuração (CIs) e relacionamentos de dependência.",
    description:
      "Este módulo centralizará todos os itens de configuração (servidores, aplicações, bancos de dados, redes e dependências) isolados por organização.",
    plannedCapabilities: [
      "Árvore e grafo de dependências entre CIs e serviços",
      "Histórico de alterações e auditoria de atributos",
      "Classificação por tipo de CI, ambiente e criticidade",
    ],
    stageTag: "Planejado para etapas futuras",
  },
  assets: {
    slug: "assets",
    title: "Inventário de Ativos",
    subtitle: "Controle completo de hardware, software, licenças e ciclo de vida.",
    description:
      "Gerenciamento detalhado de ativos físicos e virtuais, contratos de garantia, alocação por departamento e status operacional.",
    plannedCapabilities: [
      "Cadastro e importação de ativos de hardware e software",
      "Controle de ciclo de vida, garantias e depreciação",
      "Vínculo direto com usuários e organizações",
    ],
    stageTag: "Planejado para etapas futuras",
  },
  discovery: {
    slug: "discovery",
    title: "Discovery Automático",
    subtitle: "Descoberta contínua de equipamentos e serviços na infraestrutura.",
    description:
      "Área destinada à configuração de coletores, agendamentos de varredura de rede e conciliação automática com o CMDB.",
    plannedCapabilities: [
      "Agentes e varreduras SNMP, WMI, SSH e APIs Cloud",
      "Detecção de novos dispositivos e alterações de hardware",
      "Fila de aprovação e conciliação no CMDB",
    ],
    stageTag: "Planejado para etapas futuras",
  },
  services: {
    slug: "services",
    title: "Catálogo de Serviços de TI",
    subtitle: "Definição de serviços de negócio, SLAs e dependências técnicas.",
    description:
      "Estruturação dos serviços entregues às áreas de negócio, com responsáveis, acordos de nível de serviço (SLA) e impacto em CIs.",
    plannedCapabilities: [
      "Catálogo de serviços por organização",
      "Monitoramento de SLAs e janelas de disponibilidade",
      "Análise de impacto em cascata a partir de CIs",
    ],
    stageTag: "Planejado para etapas futuras",
  },
  incidents: {
    slug: "incidents",
    title: "Gerenciamento de Incidentes",
    subtitle: "Registro, triagem, priorização e restauração ágil de serviços.",
    description:
      "Fluxo completo de atendimento ITSM para restauração rápida de incidentes com vínculo direto aos ativos e serviços afetados.",
    plannedCapabilities: [
      "Fila de atendimento com SLA e matriz de prioridade",
      "Associação automática a CIs e serviços do CMDB",
      "Linha do tempo de ações e escalonamento",
    ],
    stageTag: "Planejado para etapas futuras",
  },
  problems: {
    slug: "problems",
    title: "Gerenciamento de Problemas",
    subtitle: "Investigação de causa raiz e registro de erros conhecidos.",
    description:
      "Correlação de incidentes recorrentes, análise de causa raiz (RCA) e documentação de soluções de contorno.",
    plannedCapabilities: [
      "Agrupamento de incidentes relacionados",
      "Registro de Erros Conhecidos (KEDB)",
      "Geração de requisições de mudança corretivas",
    ],
    stageTag: "Planejado para etapas futuras",
  },
  changes: {
    slug: "changes",
    title: "Gerenciamento de Mudanças",
    subtitle: "Planejamento, avaliação de risco e aprovação de mudanças (CAB).",
    description:
      "Controle estruturado de mudanças em produção com análise de impacto no CMDB e calendário de janelas.",
    plannedCapabilities: [
      "Fluxos de mudança padrão, normal e emergencial",
      "Avaliação automática de CIs impactados",
      "Aprovações e plano de rollback documentado",
    ],
    stageTag: "Planejado para etapas futuras",
  },
  knowledge: {
    slug: "knowledge",
    title: "Base de Conhecimento",
    subtitle: "Artigos técnicos, runbooks e procedimentos operacionais.",
    description:
      "Repositório centralizado de documentação operacional, guias de resolução de incidentes e boas práticas por equipe.",
    plannedCapabilities: [
      "Editor estruturado de artigos e runbooks",
      "Categorização por serviço, tecnologia e organização",
      "Sugestão contextual durante o atendimento de incidentes",
    ],
    stageTag: "Planejado para etapas futuras",
  },
  reports: {
    slug: "reports",
    title: "Relatórios e Auditoria",
    subtitle: "Indicadores gerenciais, conformidade e trilhas de auditoria.",
    description:
      "Painéis analíticos e exportação de relatórios executivos sobre disponibilidade, SLA, inventário e governança multi-tenant.",
    plannedCapabilities: [
      "Relatórios de SLA, MTTR e volume de incidentes",
      "Auditoria de alterações no CMDB e acessos",
      "Exportação em CSV e PDF por organização",
    ],
    stageTag: "Planejado para etapas futuras",
  },
  organizations: {
    slug: "organizations",
    title: "Organizações (Multi-Tenant)",
    subtitle: "Gestão isolada de empresas, ambientes e quotas da plataforma.",
    description:
      "Administração centralizada das empresas clientes, garantindo isolamento lógico de dados, usuários, ativos e configurações.",
    plannedCapabilities: [
      "Provisionamento de novas organizações/tenants",
      "Isolamento de CMDB, ativos e fluxos ITSM",
      "Configuração de domínios e políticas por empresa",
    ],
    stageTag: "Planejado para etapas futuras",
  },
  users: {
    slug: "users",
    title: "Usuários e Permissões",
    subtitle: "Controle de acesso baseado em papéis (RBAC) por organização.",
    description:
      "Gerenciamento de operadores, administradores, solicitantes e perfis de acesso integráveis futuramente ao Supabase Auth.",
    plannedCapabilities: [
      "Perfis de acesso granulares (Admin, Analista, Leitor)",
      "Vínculo multiempresa e equipes de atendimento",
      "Integração futura com autenticação e SSO",
    ],
    stageTag: "Planejado para etapas futuras",
  },
  settings: {
    slug: "settings",
    title: "Configurações da Plataforma",
    subtitle: "Preferências gerais, integrações futuras e parâmetros do sistema.",
    description:
      "Configurações globais e por organização, incluindo preparativos para conexão com PostgreSQL/Supabase e notificações.",
    plannedCapabilities: [
      "Parâmetros de SLA, horários úteis e notificações",
      "Gerenciamento de chaves e webhooks futuros",
      "Personalização visual por organização",
    ],
    stageTag: "Planejado para etapas futuras",
  },
};
