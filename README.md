# Enterprise CMDB

Plataforma SaaS Multi-Tenant de **ITSM + CMDB** destinada ao gerenciamento de configuração, inventário de ativos, descoberta de infraestrutura, incidentes, problemas, mudanças e serviços de TI para múltiplas empresas.

---

## Tecnologias Utilizadas

- **Next.js 15** (`App Router`)
- **React 19**
- **TypeScript 5**
- **Tailwind CSS 3** (`postcss` + `autoprefixer`)
- **Lucide React** (ícones)
- **ESLint 9** (`eslint-config-next`)

---

## Requisitos para Desenvolvimento

- **Node.js**: `>= 18.18.0` (testado em `v18.19.1`)
- **npm**: `>= 9.x`
- **Git**

---

## Instalação e Execução Local

```bash
# 1. Instalar dependências
npm install

# 2. (Opcional) Copiar o modelo de variáveis de ambiente quando for configurar integrações futuras
cp .env.example .env.local

# 3. Iniciar servidor de desenvolvimento
npm run dev
```

Acesse `http://localhost:3000` (ou a porta indicada no terminal).

---

## Scripts Disponíveis

| Comando | Descrição |
| --- | --- |
| `npm run dev` | Inicia o servidor de desenvolvimento Next.js |
| `npm run build` | Gera o build otimizado de produção |
| `npm run start` | Executa o servidor de produção (`next start`) |
| `npm run lint` | Executa a verificação de lint com ESLint |
| `npm run typecheck` | Executa a checagem de tipos TypeScript (`tsc --noEmit`) |

---

## Estrutura de Pastas

```text
src/
├── app/
│   ├── (dashboard)/         # Grupo de rotas com Sidebar e Topbar
│   │   ├── dashboard/       # Visão geral (KPIs, gráficos, atividades, alertas)
│   │   ├── cmdb/            # Itens de Configuração
│   │   ├── assets/          # Inventário de Ativos
│   │   ├── discovery/       # Discovery Automático
│   │   ├── services/        # Catálogo de Serviços
│   │   ├── incidents/       # Gerenciamento de Incidentes
│   │   ├── problems/        # Gerenciamento de Problemas
│   │   ├── changes/         # Gerenciamento de Mudanças
│   │   ├── knowledge/       # Base de Conhecimento
│   │   ├── reports/         # Relatórios e Auditoria
│   │   ├── organizations/   # Organizações (Multi-Tenant)
│   │   ├── users/           # Usuários e Permissões
│   │   ├── settings/        # Configurações
│   │   └── layout.tsx
│   ├── error.tsx            # Error Boundary global
│   ├── loading.tsx          # Loading Boundary global
│   ├── not-found.tsx        # Página 404 global
│   ├── globals.css          # Estilos globais e importação de tokens
│   ├── layout.tsx           # Root Layout (pt-BR)
│   └── page.tsx             # Redirecionamento para /dashboard
├── components/
│   ├── dashboard/           # Cards, gráficos, atividades, alertas e placeholders
│   ├── layout/              # Sidebar, Topbar e DashboardLayout
│   ├── shared/              # LoadingState, ErrorState, EmptyState, NotFoundState, FeedbackBanner
│   └── ui/                  # Button, Card, Badge
├── config/
│   ├── site.ts              # Metadados gerais da plataforma
│   └── theme.ts             # Tokens da paleta oficial azul-claro
├── hooks/
│   └── use-disclosure.ts    # Hook reutilizável para estados de abertura/fechamento
├── lib/
│   ├── constants.ts         # Menus, rotas e títulos
│   ├── env.ts               # Leitura e validação centralizada de variáveis de ambiente
│   ├── mock-data.ts         # Dados demonstrativos fictícios (Etapa 01/02)
│   └── utils.ts             # Utilitários gerais (`cn`, formatação)
├── modules/
│   └── registry.ts          # Registro modular de domínios para evolução Multi-Tenant
├── styles/
│   └── tokens.css           # Variáveis CSS da identidade visual
└── types/
    └── index.ts             # Tipagens TypeScript compartilhadas
```

---

## Variáveis de Ambiente

O arquivo `.env.example` documenta as variáveis preparadas para etapas futuras:

- `NEXT_PUBLIC_APP_URL`: URL pública da aplicação.
- `NEXT_PUBLIC_APP_NAME`: Nome exibido da plataforma (padrão: `Enterprise CMDB`).
- `NEXT_PUBLIC_SUPABASE_URL`: URL do projeto Supabase (uso futuro).
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`: Chave pública anônima do Supabase (uso futuro).
- `SUPABASE_SERVICE_ROLE_KEY`: Chave privada de serviço (**exclusiva do servidor**; nunca utilizar `NEXT_PUBLIC_`).

A leitura centralizada fica em `src/lib/env.ts`. Nesta etapa, nenhuma variável secreta ou conexão externa é obrigatória.

---

## Deploy na Vercel e Portabilidade para VPS

1. Conecte o repositório Git na **Vercel**.
2. Framework Preset: **Next.js** (detecção automática).
3. Build Command: `npm run build` | Output Directory: `.next` (padrão).
4. Configure as variáveis de ambiente desejadas no painel da Vercel (conforme `.env.example`).
5. **Portabilidade**: O projeto não utiliza recursos proprietários da Vercel, podendo ser executado diretamente em uma **Hostinger VPS** via `npm run build` e `npm run start` com Node.js e proxy reverso (Nginx/PM2).
