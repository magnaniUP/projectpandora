"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { tryGetPublicAppUrl } from "@/lib/env";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Copy,
  Download,
  Info,
  KeyRound,
  Laptop,
  RefreshCw,
  ShieldAlert,
  ShieldOff,
  Terminal,
  Wifi,
  WifiOff,
  X,
} from "lucide-react";
import type {
  AgentDiagnosticAuditRow,
  AgentDiagnosticJobRow,
  AgentDistManifest,
  AgentTokenRow,
  EndpointAgentRow,
} from "@/modules/agents/queries";
import {
  createActivationTokenAction,
  revokeActivationTokenAction,
  revokeAgentAction,
  updateAgentPolicyAction,
} from "@/modules/agents/actions";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { FeedbackBanner } from "@/components/shared/feedback-banner";

type AgentPortalTab =
  | "overview"
  | "downloads"
  | "activation"
  | "computers"
  | "diagnostics";

function formatDateTimeBr(value: string | null): string {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleString("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
  });
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function connectionBadge(status: EndpointAgentRow["effectiveStatus"]) {
  switch (status) {
    case "connected":
      return (
        <Badge variant="success" className="gap-1">
          <Wifi className="h-3 w-3" />
          Conectado
        </Badge>
      );
    case "offline":
      return (
        <Badge variant="warning" className="gap-1">
          <WifiOff className="h-3 w-3" />
          Offline
        </Badge>
      );
    case "revoked":
      return (
        <Badge variant="danger" className="gap-1">
          <ShieldOff className="h-3 w-3" />
          Revogado
        </Badge>
      );
    case "disabled":
      return (
        <Badge variant="neutral" className="gap-1">
          <ShieldAlert className="h-3 w-3" />
          Desabilitado
        </Badge>
      );
    default:
      return <Badge variant="neutral">Ativo</Badge>;
  }
}

export function AgentPortal({
  organizationName,
  agents,
  tokens,
  jobs,
  audits,
  manifest,
  canManage,
}: {
  organizationName: string;
  agents: EndpointAgentRow[];
  tokens: AgentTokenRow[];
  jobs: AgentDiagnosticJobRow[];
  audits: AgentDiagnosticAuditRow[];
  manifest: AgentDistManifest;
  canManage: boolean;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [activeTab, setActiveTab] = useState<AgentPortalTab>("overview");
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  // Token form
  const [label, setLabel] = useState("Onboarding Endpoints");
  const [expiresHours, setExpiresHours] = useState(24);
  const [maxUses, setMaxUses] = useState(5);
  const [generatedToken, setGeneratedToken] = useState<{
    rawToken: string;
    expiresAt: string;
  } | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Computer details & policy modal/drawer
  const [selectedAgent, setSelectedAgent] = useState<EndpointAgentRow | null>(null);
  const [intervalMinutes, setIntervalMinutes] = useState(60);
  const [collectHw, setCollectHw] = useState(true);
  const [collectNet, setCollectNet] = useState(true);
  const [collectSw, setCollectSw] = useState(true);

  const resolvedAppUrl = tryGetPublicAppUrl();
  const origin = resolvedAppUrl.ok
    ? resolvedAppUrl.url
    : typeof window !== "undefined"
      ? window.location.origin
      : "";

  const connectedCount = agents.filter((a) => a.effectiveStatus === "connected").length;
  const offlineCount = agents.filter(
    (a) => a.effectiveStatus === "offline" || a.effectiveStatus === "pending_activation"
  ).length;
  const failedJobsCount = jobs.filter((j) => j.status === "failed").length;

  function copyValue(key: string, value: string) {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(value);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2000);
    }
  }

  function handleGenerateToken(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    startTransition(async () => {
      const res = await createActivationTokenAction({
        label,
        expiresHours,
        maxUses,
      });
      if (!res.ok) {
        setFeedback({ type: "error", message: res.error });
        return;
      }
      setGeneratedToken({ rawToken: res.rawToken, expiresAt: res.expiresAt });
      setFeedback({
        type: "success",
        message:
          "Token de ativação gerado. Copie agora — por segurança o valor original não é armazenado em texto claro.",
      });
      router.refresh();
    });
  }

  function handleRevokeToken(token: AgentTokenRow) {
    setFeedback(null);
    startTransition(async () => {
      const res = await revokeActivationTokenAction(token.id);
      if (!res.ok) {
        setFeedback({ type: "error", message: res.error });
        return;
      }
      setFeedback({
        type: "success",
        message: `Token "${token.label}" (${token.tokenPrefix}...) revogado.`,
      });
      router.refresh();
    });
  }

  function handleRevokeAgent(agent: EndpointAgentRow) {
    setFeedback(null);
    startTransition(async () => {
      const res = await revokeAgentAction(agent.id);
      if (!res.ok) {
        setFeedback({ type: "error", message: res.error });
        return;
      }
      if (selectedAgent?.id === agent.id) {
        setSelectedAgent(null);
      }
      setFeedback({
        type: "success",
        message: `Agente ${agent.agentIdentifier} (${agent.hostname}) revogado.`,
      });
      router.refresh();
    });
  }

  function openAgentDetails(agent: EndpointAgentRow) {
    setSelectedAgent(agent);
    setIntervalMinutes(agent.collectionIntervalMinutes);
    setCollectHw(agent.collectHardware);
    setCollectNet(agent.collectNetwork);
    setCollectSw(agent.collectSoftware);
  }

  function handleSavePolicy() {
    if (!selectedAgent) return;
    setFeedback(null);
    startTransition(async () => {
      const res = await updateAgentPolicyAction({
        agentId: selectedAgent.id,
        collectionIntervalMinutes: intervalMinutes,
        collectHardware: collectHw,
        collectNetwork: collectNet,
        collectSoftware: collectSw,
      });
      if (!res.ok) {
        setFeedback({ type: "error", message: res.error });
        return;
      }
      setSelectedAgent(null);
      setFeedback({
        type: "success",
        message: `Política de coleta do agente ${selectedAgent.hostname} atualizada.`,
      });
      router.refresh();
    });
  }

  const tabs: Array<{
    id: AgentPortalTab;
    label: string;
    icon: React.ReactNode;
    badge?: number;
  }> = [
    { id: "overview", label: "Apresentação", icon: <Info className="h-4 w-4" /> },
    {
      id: "downloads",
      label: "Downloads",
      icon: <Download className="h-4 w-4" />,
      badge: manifest.artifacts.length,
    },
    {
      id: "activation",
      label: "Ativação",
      icon: <KeyRound className="h-4 w-4" />,
      badge: tokens.filter((t) => !t.revokedAt).length,
    },
    {
      id: "computers",
      label: "Computadores",
      icon: <Laptop className="h-4 w-4" />,
      badge: agents.length,
    },
    {
      id: "diagnostics",
      label: "Diagnóstico",
      icon: <Activity className="h-4 w-4" />,
      badge: failedJobsCount > 0 ? failedJobsCount : undefined,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <Card className="border border-[#DCE6F2] bg-gradient-to-r from-[#2196F3] to-[#1976D2] p-6 text-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-medium">
              <Download className="h-3.5 w-3.5" />
              Agente Multiplataforma • v{manifest.agentVersion}
            </div>
            <h1 className="mt-2 text-2xl font-bold tracking-tight">
              Agente de Inventário
            </h1>
            <p className="mt-1 max-w-2xl text-sm text-[#E3F2FD]">
              Coleta automatizada de hardware, sistema operacional, rede e softwares instalados com envio seguro para a organização <strong>{organizationName}</strong>.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="secondary"
              onClick={() => setActiveTab("downloads")}
              className="bg-white text-[#1976D2] hover:bg-[#E3F2FD]"
            >
              <Download className="h-4 w-4 mr-1.5" />
              Baixar Instalador
            </Button>
            {canManage && (
              <Button
                variant="outline"
                onClick={() => setActiveTab("activation")}
                className="border-white/40 bg-white/10 text-white hover:bg-white/20"
              >
                <KeyRound className="h-4 w-4 mr-1.5" />
                Gerar Token
              </Button>
            )}
          </div>
        </div>
      </Card>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Card className="border border-[#E3EAF2] bg-white p-4">
          <div className="text-xs text-[#607286]">Computadores registrados</div>
          <div className="mt-1 text-2xl font-bold text-[#263445]">{agents.length}</div>
        </Card>
        <Card className="border border-[#E3EAF2] bg-white p-4">
          <div className="text-xs text-[#607286]">Conectados agora</div>
          <div className="mt-1 text-2xl font-bold text-emerald-700">{connectedCount}</div>
        </Card>
        <Card className="border border-[#E3EAF2] bg-white p-4">
          <div className="text-xs text-[#607286]">Offline / Aguardando</div>
          <div className="mt-1 text-2xl font-bold text-amber-700">{offlineCount}</div>
        </Card>
        <Card className="border border-[#E3EAF2] bg-white p-4">
          <div className="text-xs text-[#607286]">Pacotes disponíveis</div>
          <div className="mt-1 text-2xl font-bold text-[#1976D2]">
            {manifest.artifacts.length}
          </div>
        </Card>
      </div>

      {feedback && (
        <FeedbackBanner
          variant={feedback.type}
          message={feedback.message}
        />
      )}

      {/* Navigation Tabs */}
      <Card className="border border-[#E3EAF2] bg-white">
        <div className="flex flex-wrap gap-1 border-b border-[#E3EAF2] px-4 pt-3">
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 rounded-t-lg px-4 py-2.5 text-sm font-medium transition-colors cursor-pointer ${
                  active
                    ? "border-b-2 border-[#2196F3] text-[#1976D2] bg-[#F5F9FF]"
                    : "text-[#607286] hover:text-[#263445] hover:bg-[#F8FBFF]"
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
                {typeof tab.badge === "number" && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                      active
                        ? "bg-[#2196F3] text-white"
                        : "bg-[#EEF4FB] text-[#4D5E73]"
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="p-5">
          {/* A. APRESENTAÇÃO */}
          {activeTab === "overview" && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="rounded-xl border border-[#E3EAF2] bg-[#F8FBFF] p-4">
                  <h2 className="text-sm font-semibold text-[#263445]">
                    O que é e para que serve?
                  </h2>
                  <p className="mt-2 text-xs leading-relaxed text-[#607286]">
                    O <strong>Agente de Inventário</strong> é um serviço leve em segundo plano instalado nos computadores e servidores da sua organização. Ele elimina o cadastro manual e mantém a <strong>CMDB</strong>, o <strong>ITAM</strong>, o <strong>SAM</strong> e o <strong>Discovery</strong> sincronizados automaticamente por HTTPS, sem exigir navegador aberto.
                  </p>
                </div>

                <div className="rounded-xl border border-[#E3EAF2] bg-[#F8FBFF] p-4">
                  <h2 className="text-sm font-semibold text-[#263445]">
                    Quais informações são coletadas?
                  </h2>
                  <ul className="mt-2 space-y-1 text-xs text-[#607286] list-disc pl-4">
                    <li>Sistema operacional, versão, arquitetura e kernel.</li>
                    <li>Fabricante, modelo, CPU, memória RAM e disco.</li>
                    <li>Interfaces de rede, endereços IP e MAC primários.</li>
                    <li>Softwares instalados (dpkg/rpm, Registro Windows, /Applications macOS).</li>
                  </ul>
                </div>
              </div>

              <div className="rounded-xl border border-[#DCE6F2] bg-white p-4">
                <h2 className="text-sm font-semibold text-[#263445]">
                  Como instalar e acompanhar em 4 passos
                </h2>
                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-4 text-xs">
                  <div className="rounded-lg bg-[#F5F9FF] p-3 border border-[#E3EAF2]">
                    <div className="font-bold text-[#1976D2]">1. Gerar Token</div>
                    <p className="mt-1 text-[#607286]">
                      Na aba <strong>Ativação</strong>, gere um Token temporário vinculado à organização ativa.
                    </p>
                  </div>
                  <div className="rounded-lg bg-[#F5F9FF] p-3 border border-[#E3EAF2]">
                    <div className="font-bold text-[#1976D2]">2. Baixar Pacote</div>
                    <p className="mt-1 text-[#607286]">
                      Na aba <strong>Downloads</strong>, faça o download do instalador real para seu sistema.
                    </p>
                  </div>
                  <div className="rounded-lg bg-[#F5F9FF] p-3 border border-[#E3EAF2]">
                    <div className="font-bold text-[#1976D2]">3. Instalar &amp; Ativar</div>
                    <p className="mt-1 text-[#607286]">
                      Execute o instalador e informe a URL e o Token quando solicitado.
                    </p>
                  </div>
                  <div className="rounded-lg bg-[#F5F9FF] p-3 border border-[#E3EAF2]">
                    <div className="font-bold text-[#1976D2]">4. Acompanhar</div>
                    <p className="mt-1 text-[#607286]">
                      Veja status, IP, política e falhas nas abas <strong>Computadores</strong> e <strong>Diagnóstico</strong>.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* B. DOWNLOADS */}
          {activeTab === "downloads" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#607286]">
                <span>
                  Versão empacotada: <strong>v{manifest.agentVersion}</strong> • Gerado em:{" "}
                  <strong>{formatDateTimeBr(manifest.builtAt)}</strong>
                </span>
                <span>
                  Nenhum Token ou credencial é embutido nos pacotes.
                </span>
              </div>

              {manifest.artifacts.length === 0 ? (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
                  Nenhum artefato encontrado em <code>agent/dist/</code>. Execute{" "}
                  <code>python3 agent/build.py</code> no ambiente de build para gerar os instaladores.
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {manifest.artifacts.map((art) => (
                    <div
                      key={art.id}
                      className="flex flex-col justify-between rounded-xl border border-[#E3EAF2] bg-[#F8FBFF] p-4"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h3 className="text-sm font-semibold text-[#263445]">
                              {art.label}
                            </h3>
                            <p className="mt-0.5 font-mono text-[11px] text-[#607286]">
                              {art.filename} • {formatBytes(art.sizeBytes)}
                            </p>
                          </div>
                          <Badge variant={art.testedInEnv ? "success" : "warning"}>
                            {art.testedInEnv ? "Validado Linux" : "Requer teste nativo"}
                          </Badge>
                        </div>
                        <p className="mt-2 text-xs text-[#607286]">{art.notes}</p>
                        <div className="mt-2 rounded bg-white px-2.5 py-1.5 font-mono text-[10px] text-[#4D5E73] border border-[#E3EAF2] break-all">
                          SHA-256: {art.sha256}
                        </div>
                      </div>

                      <div className="mt-4 flex items-center justify-between gap-2">
                        <a
                          href={`/api/agents/download/${encodeURIComponent(art.filename)}`}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#2196F3] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1976D2] transition-colors"
                        >
                          <Download className="h-3.5 w-3.5" />
                          Baixar {art.format.toUpperCase()}
                        </a>
                        <span className="text-[11px] text-[#7A8CA0]">
                          Download autenticado
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-900">
                <div className="font-semibold flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  Windows: Sem necessidade de Python pré-instalado ou no PATH
                </div>
                <p className="mt-1 text-emerald-800">
                  Extraia o arquivo <code>.zip</code> e execute <code>install-wizard.bat</code> (ou <code>install.ps1</code> como Administrador). O instalador localiza automaticamente o Python existente no computador ou baixa o runtime portátil oficial em <code>C:\Program Files\EnterpriseCMDB\Agent\runtime</code>, sem alterar o <code>PATH</code> do sistema.
                </p>
              </div>

              <div className="rounded-xl border border-[#E3EAF2] bg-white p-4 text-xs text-[#607286]">
                <div className="font-semibold text-[#263445] flex items-center gap-1.5">
                  <Terminal className="h-4 w-4 text-[#1976D2]" />
                  Nota sobre compilação nativa Windows (.exe / .msi) e macOS (.pkg)
                </div>
                <p className="mt-1">
                  Neste servidor Linux foram gerados pacotes reais verificáveis: <code>.deb</code> (<code>dpkg-deb</code>), <code>.tar.gz</code> Linux, <code>.zip</code> Windows (<code>install-wizard.bat</code> / <code>install.ps1</code> / <code>uninstall.ps1</code>) e <code>.tar.gz</code> macOS (<code>LaunchDaemon</code>). Binários <code>.exe</code>/<code>.msi</code> e <code>.pkg</code> assinados devem ser compilados em pipeline nativo Windows/macOS conforme documentado em <code>agent/README.md</code>.
                </p>
              </div>
            </div>
          )}

          {/* C. ATIVAÇÃO */}
          {activeTab === "activation" && (
            <div className="space-y-5">
              {canManage ? (
                <div className="rounded-xl border border-[#DCE6F2] bg-[#F8FBFF] p-4">
                  <h2 className="text-sm font-semibold text-[#263445]">
                    Gerar Token de Ativação (Organização: {organizationName})
                  </h2>
                  <p className="mt-1 text-xs text-[#607286]">
                    Reutiliza o serviço de tokens hash SHA-256 existente. O token expira automaticamente e possui limite de usos configurável.
                  </p>

                  <form
                    onSubmit={handleGenerateToken}
                    className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-4 items-end"
                  >
                    <div>
                      <label className="block text-xs font-medium text-[#4D5E73]">
                        Rótulo
                      </label>
                      <input
                        type="text"
                        value={label}
                        onChange={(e) => setLabel(e.target.value)}
                        required
                        className="mt-1 w-full rounded-lg border border-[#D4DFEC] bg-white px-3 py-1.5 text-sm text-[#263445]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#4D5E73]">
                        Validade (horas)
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={720}
                        value={expiresHours}
                        onChange={(e) => setExpiresHours(Number(e.target.value))}
                        className="mt-1 w-full rounded-lg border border-[#D4DFEC] bg-white px-3 py-1.5 text-sm text-[#263445]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#4D5E73]">
                        Máximo de ativações
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={100}
                        value={maxUses}
                        onChange={(e) => setMaxUses(Number(e.target.value))}
                        className="mt-1 w-full rounded-lg border border-[#D4DFEC] bg-white px-3 py-1.5 text-sm text-[#263445]"
                      />
                    </div>
                    <Button type="submit" disabled={isPending} className="gap-1.5">
                      <KeyRound className="h-4 w-4" />
                      Gerar Token
                    </Button>
                  </form>

                  {generatedToken && (
                    <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-950 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2 font-semibold">
                        <span className="flex items-center gap-1.5">
                          <CheckCircle2 className="h-4 w-4 text-emerald-700" />
                          Token gerado (expira em {formatDateTimeBr(generatedToken.expiresAt)})
                        </span>
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => copyValue("raw", generatedToken.rawToken)}
                            className="h-7 gap-1 text-xs"
                          >
                            <Copy className="h-3.5 w-3.5" />
                            {copiedKey === "raw" ? "Token Copiado" : "Copiar Token"}
                          </Button>
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() =>
                              copyValue(
                                "cmd",
                                `sudo ecmdb-agent activate --server ${origin} --token ${generatedToken.rawToken}`
                              )
                            }
                            className="h-7 gap-1 text-xs"
                          >
                            <Copy className="h-3.5 w-3.5" />
                            {copiedKey === "cmd" ? "Comando Copiado" : "Copiar Comando"}
                          </Button>
                        </div>
                      </div>
                      <pre className="overflow-x-auto rounded-lg bg-[#162231] p-2.5 text-[11px] text-emerald-200">
                        {`Token: ${generatedToken.rawToken}\nLinux (.deb): sudo ecmdb-agent activate --server ${origin} --token ${generatedToken.rawToken}\nWindows: .\\install.ps1 -ServerUrl "${origin}" -ActivationToken "${generatedToken.rawToken}"`}
                      </pre>
                    </div>
                  )}
                </div>
              ) : (
                <div className="rounded-xl border border-[#E3EAF2] bg-[#F8FBFF] p-4 text-xs text-[#607286]">
                  Seu perfil possui acesso somente leitura para tokens de ativação.
                </div>
              )}

              <div className="space-y-2">
                <h3 className="text-sm font-semibold text-[#263445]">
                  Tokens Emitidos ({tokens.length})
                </h3>
                {tokens.length === 0 ? (
                  <p className="text-xs text-[#7A8CA0]">Nenhum token registrado ainda.</p>
                ) : (
                  <div className="space-y-2">
                    {tokens.map((t) => {
                      const expired = new Date(t.expiresAt).getTime() <= Date.now();
                      const exhausted = t.usesCount >= t.maxUses;
                      const revoked = Boolean(t.revokedAt);
                      const statusLabel = revoked
                        ? "Revogado"
                        : expired
                        ? "Expirado"
                        : exhausted
                        ? "Esgotado"
                        : "Válido";
                      const badgeVariant = revoked
                        ? "danger"
                        : expired || exhausted
                        ? "warning"
                        : "success";

                      return (
                        <div
                          key={t.id}
                          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E3EAF2] bg-white px-4 py-3 text-xs"
                        >
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-semibold text-[#263445]">
                                {t.label}
                              </span>
                              <Badge variant={badgeVariant}>{statusLabel}</Badge>
                              <span className="font-mono text-[11px] text-[#7A8CA0]">
                                {t.tokenPrefix}…
                              </span>
                            </div>
                            <div className="mt-1 text-[#607286]">
                              Utilização: <strong>{t.usesCount}/{t.maxUses}</strong> • Validade:{" "}
                              {formatDateTimeBr(t.expiresAt)} • Criado em:{" "}
                              {formatDateTimeBr(t.createdAt)}
                            </div>
                          </div>

                          {canManage && !revoked && (
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={isPending}
                              onClick={() => handleRevokeToken(t)}
                              className="text-xs border-rose-200 text-rose-700 hover:bg-rose-50"
                            >
                              <ShieldOff className="h-3.5 w-3.5 mr-1" />
                              Revogar Token
                            </Button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* D. COMPUTADORES */}
          {activeTab === "computers" && (
            <div className="space-y-4">
              {agents.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[#CFDCEB] bg-[#F8FBFF] p-8 text-center text-xs text-[#607286]">
                  Nenhum computador ativado nesta organização. Gere um token na aba{" "}
                  <strong>Ativação</strong> e instale o agente a partir da aba{" "}
                  <strong>Downloads</strong>.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-[#E3EAF2] text-[#607286]">
                        <th className="py-2.5 pr-3 font-semibold">Computador</th>
                        <th className="py-2.5 pr-3 font-semibold">Sistema / IP</th>
                        <th className="py-2.5 pr-3 font-semibold">Versão</th>
                        <th className="py-2.5 pr-3 font-semibold">Instalação</th>
                        <th className="py-2.5 pr-3 font-semibold">Últ. Comunicação</th>
                        <th className="py-2.5 pr-3 font-semibold">Últ. Coleta</th>
                        <th className="py-2.5 pr-3 font-semibold">Conexão</th>
                        <th className="py-2.5 pr-3 font-semibold">Inventário</th>
                        <th className="py-2.5 text-right font-semibold">Ações</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EEF3F9]">
                      {agents.map((a) => (
                        <tr key={a.id} className="hover:bg-[#F8FBFF]">
                          <td className="py-3 pr-3">
                            <div className="font-semibold text-[#263445]">{a.hostname}</div>
                            <div className="font-mono text-[10px] text-[#7A8CA0]">
                              {a.agentIdentifier}
                            </div>
                            <div className="text-[10px] text-[#607286]">
                              {a.organizationName}
                            </div>
                          </td>
                          <td className="py-3 pr-3 text-[#4D5E73]">
                            <div>
                              {a.osName} {a.osVersion ?? ""}
                            </div>
                            <div className="text-[11px] text-[#7A8CA0]">
                              IP: {a.ipAddress ?? "—"}
                            </div>
                          </td>
                          <td className="py-3 pr-3 text-[#4D5E73]">v{a.agentVersion}</td>
                          <td className="py-3 pr-3 text-[#607286]">
                            {formatDateTimeBr(a.activatedAt)}
                          </td>
                          <td className="py-3 pr-3 text-[#607286]">
                            {formatDateTimeBr(a.lastSeenAt)}
                          </td>
                          <td className="py-3 pr-3 text-[#607286]">
                            {formatDateTimeBr(a.lastCollectionAt)}
                          </td>
                          <td className="py-3 pr-3">{connectionBadge(a.effectiveStatus)}</td>
                          <td className="py-3 pr-3">
                            <Badge
                              variant={
                                a.lastCollectionStatus === "success"
                                  ? "success"
                                  : a.lastCollectionStatus === "failed"
                                  ? "danger"
                                  : "neutral"
                              }
                            >
                              {a.lastCollectionStatus ?? "aguardando"}
                            </Badge>
                          </td>
                          <td className="py-3 text-right">
                            <Button
                              size="sm"
                              variant="secondary"
                              onClick={() => openAgentDetails(a)}
                              className="text-xs"
                            >
                              Detalhes
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* E. DIAGNÓSTICO */}
          {activeTab === "diagnostics" && (
            <div className="space-y-5">
              <div className="rounded-xl border border-[#E3EAF2] bg-[#F8FBFF] p-4 text-xs text-[#607286]">
                <div className="font-semibold text-[#263445] flex items-center gap-1.5">
                  <Terminal className="h-4 w-4 text-[#1976D2]" />
                  Suporte e Logs Locais no Endpoint
                </div>
                <p className="mt-1">
                  Para diagnóstico local no computador gerenciado, execute{" "}
                  <code>ecmdb-agent status</code> e <code>ecmdb-agent logs --lines 50</code>{" "}
                  (ou consulte <code>/var/lib/ecmdb-agent/logs/agent.log</code> no Linux /{" "}
                  <code>%ProgramData%\EnterpriseCMDB\Agent\logs\agent.log</code> no Windows).
                </p>
              </div>

              <div>
                <h3 className="text-sm font-semibold text-[#263445] mb-2">
                  Histórico de Coletas e Comunicações ({jobs.length})
                </h3>
                {jobs.length === 0 ? (
                  <p className="text-xs text-[#7A8CA0]">
                    Nenhuma coleta recebida de agentes ainda.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {jobs.map((j) => (
                      <div
                        key={j.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E3EAF2] bg-white px-4 py-2.5 text-xs"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-semibold text-[#1976D2]">
                              {j.jobCode}
                            </span>
                            <span className="font-medium text-[#263445]">{j.title}</span>
                            <Badge
                              variant={
                                j.status === "completed"
                                  ? "success"
                                  : j.status === "failed"
                                  ? "danger"
                                  : "warning"
                              }
                            >
                              {j.status}
                            </Badge>
                          </div>
                          <div className="mt-0.5 text-[#607286]">
                            {j.scopeSummary ?? "—"} • Início: {formatDateTimeBr(j.startedAt)} • Fim:{" "}
                            {formatDateTimeBr(j.finishedAt)}
                          </div>
                          {j.errorMessage && (
                            <div className="mt-1 flex items-center gap-1 text-rose-700">
                              <AlertTriangle className="h-3.5 w-3.5" />
                              Erro: {j.errorMessage}
                            </div>
                          )}
                        </div>
                        <div className="text-[11px] text-[#607286]">
                          Novos: {j.newCount} • Atualizados: {j.updatedCount} • Falhas:{" "}
                          {j.failedCount}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <h3 className="text-sm font-semibold text-[#263445] mb-2">
                  Auditoria de Ativação, Revogação e Segurança ({audits.length})
                </h3>
                {audits.length === 0 ? (
                  <p className="text-xs text-[#7A8CA0]">Nenhum evento registrado.</p>
                ) : (
                  <div className="space-y-1.5">
                    {audits.map((au) => (
                      <div
                        key={au.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#E3EAF2] bg-[#F8FBFF] px-3 py-2 text-xs"
                      >
                        <div>
                          <span className="font-mono text-[11px] font-semibold text-[#1976D2]">
                            {au.action}
                          </span>{" "}
                          <span className="text-[#263445]">{au.description}</span>
                        </div>
                        <span className="text-[11px] text-[#7A8CA0]">
                          {formatDateTimeBr(au.createdAt)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </Card>

      {/* Modal de Detalhes / Política / Revogação do Computador */}
      {selectedAgent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#263445]/50 p-4">
          <Card className="w-full max-w-xl border border-[#DCE6F2] bg-white p-5 shadow-xl">
            <div className="flex items-start justify-between gap-3 border-b border-[#E3EAF2] pb-3">
              <div>
                <h3 className="text-base font-bold text-[#263445]">
                  {selectedAgent.hostname}
                </h3>
                <p className="font-mono text-xs text-[#607286]">
                  {selectedAgent.agentIdentifier} • v{selectedAgent.agentVersion}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedAgent(null)}
                className="rounded-lg p-1 text-[#607286] hover:bg-[#F0F5FB] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3 text-xs text-[#607286]">
              <div>
                <strong>Organização:</strong> {selectedAgent.organizationName}
              </div>
              <div>
                <strong>IP:</strong> {selectedAgent.ipAddress ?? "—"}
              </div>
              <div>
                <strong>SO:</strong> {selectedAgent.osName} {selectedAgent.osVersion ?? ""} (
                {selectedAgent.architecture ?? "—"})
              </div>
              <div>
                <strong>Status:</strong> {selectedAgent.effectiveStatus}
              </div>
              <div>
                <strong>Instalação:</strong> {formatDateTimeBr(selectedAgent.activatedAt)}
              </div>
              <div>
                <strong>Última coleta:</strong>{" "}
                {formatDateTimeBr(selectedAgent.lastCollectionAt)}
              </div>
              {selectedAgent.matchedCiId && (
                <div className="col-span-2">
                  <Link
                    href={`/cmdb/${selectedAgent.matchedCiId}`}
                    className="font-semibold text-[#1976D2] hover:underline"
                  >
                    Abrir Item de Configuração (CMDB) →
                  </Link>
                </div>
              )}
              {selectedAgent.lastError && (
                <div className="col-span-2 rounded-lg bg-rose-50 p-2 text-rose-700 border border-rose-200">
                  Último erro: {selectedAgent.lastError}
                </div>
              )}
            </div>

            {canManage && selectedAgent.status !== "revoked" && (
              <div className="mt-4 border-t border-[#E3EAF2] pt-4 space-y-3 text-xs">
                <div className="font-semibold text-[#263445] flex items-center gap-1.5">
                  <RefreshCw className="h-3.5 w-3.5 text-[#1976D2]" />
                  Política de Coleta
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[#4D5E73]">Intervalo (min)</label>
                    <input
                      type="number"
                      min={5}
                      max={1440}
                      value={intervalMinutes}
                      onChange={(e) => setIntervalMinutes(Number(e.target.value))}
                      className="mt-1 w-full rounded border border-[#D4DFEC] px-2 py-1"
                    />
                  </div>
                  <div className="space-y-1.5 pt-4">
                    <label className="flex items-center gap-1.5">
                      <input
                        type="checkbox"
                        checked={collectHw}
                        onChange={(e) => setCollectHw(e.target.checked)}
                      />
                      Hardware
                    </label>
                    <label className="flex items-center gap-1.5">
                      <input
                        type="checkbox"
                        checked={collectNet}
                        onChange={(e) => setCollectNet(e.target.checked)}
                      />
                      Rede
                    </label>
                    <label className="flex items-center gap-1.5">
                      <input
                        type="checkbox"
                        checked={collectSw}
                        onChange={(e) => setCollectSw(e.target.checked)}
                      />
                      Softwares (SAM)
                    </label>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2">
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={isPending}
                    onClick={() => handleRevokeAgent(selectedAgent)}
                    className="border-rose-200 text-rose-700 hover:bg-rose-50"
                  >
                    <ShieldOff className="h-3.5 w-3.5 mr-1" />
                    Revogar Agente
                  </Button>
                  <Button size="sm" disabled={isPending} onClick={handleSavePolicy}>
                    Salvar Política
                  </Button>
                </div>
              </div>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}
