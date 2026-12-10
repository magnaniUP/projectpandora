"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { tryGetPublicAppUrl } from "@/lib/env";
import {
  CheckCircle2,
  Copy,
  KeyRound,
  Laptop,
  RefreshCw,
  ShieldAlert,
  ShieldOff,
  Terminal,
  Wifi,
  WifiOff,
} from "lucide-react";
import type { AgentTokenRow, EndpointAgentRow } from "@/modules/agents/queries";
import {
  createActivationTokenAction,
  revokeAgentAction,
  updateAgentPolicyAction,
} from "@/modules/agents/actions";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

function formatDateTimeBr(value: string | null): string {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleString("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
  });
}

function statusBadge(status: EndpointAgentRow["effectiveStatus"]) {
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
      return <Badge variant="neutral">Pendente</Badge>;
  }
}

export function AgentsConsole({
  agents,
  tokens,
  canManage,
  onFeedback,
}: {
  agents: EndpointAgentRow[];
  tokens: AgentTokenRow[];
  canManage: boolean;
  onFeedback: (fb: { type: "success" | "error"; message: string } | null) => void;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [label, setLabel] = useState("Onboarding Endpoints");
  const [expiresHours, setExpiresHours] = useState(24);
  const [maxUses, setMaxUses] = useState(5);
  const [generatedToken, setGeneratedToken] = useState<{
    rawToken: string;
    expiresAt: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  const [editingAgentId, setEditingAgentId] = useState<string | null>(null);
  const [intervalMinutes, setIntervalMinutes] = useState(60);
  const [collectHw, setCollectHw] = useState(true);
  const [collectNet, setCollectNet] = useState(true);
  const [collectSw, setCollectSw] = useState(true);

  const connectedCount = agents.filter((a) => a.effectiveStatus === "connected").length;
  const offlineCount = agents.filter(
    (a) => a.effectiveStatus === "offline" || a.effectiveStatus === "pending_activation"
  ).length;
  const revokedCount = agents.filter(
    (a) => a.effectiveStatus === "revoked" || a.effectiveStatus === "disabled"
  ).length;

  const resolvedAppUrl = tryGetPublicAppUrl();
  const origin = resolvedAppUrl.ok
    ? resolvedAppUrl.url
    : typeof window !== "undefined"
      ? window.location.origin
      : "";

  function handleGenerateToken(e: React.FormEvent) {
    e.preventDefault();
    onFeedback(null);
    startTransition(async () => {
      const res = await createActivationTokenAction({
        label,
        expiresHours,
        maxUses,
      });
      if (!res.ok) {
        onFeedback({ type: "error", message: res.error });
        return;
      }
      setGeneratedToken({
        rawToken: res.rawToken,
        expiresAt: res.expiresAt,
      });
      onFeedback({
        type: "success",
        message: "Token de ativação gerado com sucesso. Copie agora; ele não será exibido novamente.",
      });
      router.refresh();
    });
  }

  function handleRevoke(agent: EndpointAgentRow) {
    onFeedback(null);
    startTransition(async () => {
      const res = await revokeAgentAction(agent.id);
      if (!res.ok) {
        onFeedback({ type: "error", message: res.error });
        return;
      }
      onFeedback({
        type: "success",
        message: `Agente ${agent.agentIdentifier} (${agent.hostname}) revogado.`,
      });
      router.refresh();
    });
  }

  function openPolicyEditor(agent: EndpointAgentRow) {
    setEditingAgentId(agent.id);
    setIntervalMinutes(agent.collectionIntervalMinutes);
    setCollectHw(agent.collectHardware);
    setCollectNet(agent.collectNetwork);
    setCollectSw(agent.collectSoftware);
  }

  function handleSavePolicy(agentId: string) {
    onFeedback(null);
    startTransition(async () => {
      const res = await updateAgentPolicyAction({
        agentId,
        collectionIntervalMinutes: intervalMinutes,
        collectHardware: collectHw,
        collectNetwork: collectNet,
        collectSoftware: collectSw,
      });
      if (!res.ok) {
        onFeedback({ type: "error", message: res.error });
        return;
      }
      setEditingAgentId(null);
      onFeedback({
        type: "success",
        message: "Política de coleta do agente atualizada.",
      });
      router.refresh();
    });
  }

  function copyCommand(cmd: string) {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(cmd);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] p-3">
          <div className="text-xs text-[#607286]">Agentes registrados</div>
          <div className="mt-1 text-xl font-bold text-[#263445]">{agents.length}</div>
        </div>
        <div className="rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] p-3">
          <div className="text-xs text-[#607286]">Conectados agora</div>
          <div className="mt-1 text-xl font-bold text-emerald-700">{connectedCount}</div>
        </div>
        <div className="rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] p-3">
          <div className="text-xs text-[#607286]">Offline / Pendente</div>
          <div className="mt-1 text-xl font-bold text-amber-700">{offlineCount}</div>
        </div>
        <div className="rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] p-3">
          <div className="text-xs text-[#607286]">Revogados</div>
          <div className="mt-1 text-xl font-bold text-rose-700">{revokedCount}</div>
        </div>
      </div>

      {canManage && (
        <Card className="border border-[#DCE6F2] bg-[#F8FBFF] p-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#263445]">
            <KeyRound className="h-4 w-4 text-[#1976D2]" />
            Gerar Token de Ativação de Agente
          </div>
          <p className="mt-1 text-xs text-[#607286]">
            Tokens temporários vinculam novos endpoints exclusivamente à organização ativa. O agente nunca recebe chaves administrativas do banco.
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
                max={500}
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
            <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-950">
              <div className="flex items-center justify-between gap-2 font-semibold">
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-700" />
                  Comando de ativação (expira em {formatDateTimeBr(generatedToken.expiresAt)})
                </span>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() =>
                    copyCommand(
                      `python3 agent/ecmdb_agent.py activate --server ${origin} --token ${generatedToken.rawToken}`
                    )
                  }
                  className="h-7 gap-1 text-xs"
                >
                  <Copy className="h-3.5 w-3.5" />
                  {copied ? "Copiado" : "Copiar"}
                </Button>
              </div>
              <pre className="mt-2 overflow-x-auto rounded-lg bg-[#162231] p-2.5 text-[11px] text-emerald-200">
                {`python3 agent/ecmdb_agent.py activate --server ${origin} --token ${generatedToken.rawToken}`}
              </pre>
            </div>
          )}
        </Card>
      )}

      <div className="space-y-3">
        <h3 className="text-sm font-semibold text-[#263445] flex items-center gap-2">
          <Laptop className="h-4 w-4 text-[#1976D2]" />
          Endpoints Registrados ({agents.length})
        </h3>

        {agents.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#CFDCEB] bg-[#F8FBFF] p-6 text-center text-xs text-[#607286]">
            Nenhum agente endpoint ativado ainda. Gere um token acima e execute{" "}
            <code className="rounded bg-white px-1.5 py-0.5 border border-[#E3EAF2]">
              python3 agent/ecmdb_agent.py activate
            </code>{" "}
            no host desejado.
          </div>
        ) : (
          <div className="space-y-2.5">
            {agents.map((agent) => (
              <div
                key={agent.id}
                className="rounded-xl border border-[#E3EAF2] bg-white p-4 shadow-sm"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-sm text-[#263445]">
                        {agent.hostname}
                      </span>
                      {statusBadge(agent.effectiveStatus)}
                      <span className="rounded bg-[#F0F5FB] px-2 py-0.5 font-mono text-[11px] text-[#4D5E73]">
                        {agent.agentIdentifier}
                      </span>
                    </div>
                    <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#607286]">
                      <span>
                        SO: {agent.osName ?? "—"} {agent.osVersion ?? ""}{" "}
                        {agent.architecture ? `(${agent.architecture})` : ""}
                      </span>
                      <span>Agente v{agent.agentVersion ?? "—"}</span>
                      <span>Último contato: {formatDateTimeBr(agent.lastSeenAt)}</span>
                      <span>Última coleta: {formatDateTimeBr(agent.lastCollectionAt)}</span>
                      <span>Intervalo: {agent.collectionIntervalMinutes} min</span>
                    </div>
                    <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs">
                      {agent.matchedCiId ? (
                        <Link
                          href={`/cmdb/${agent.matchedCiId}`}
                          className="font-medium text-[#1976D2] hover:underline"
                        >
                          Ver CI vinculado →
                        </Link>
                      ) : (
                        <span className="text-[#7A8CA0]">CI ainda não vinculado</span>
                      )}
                      {agent.matchedAssetId && (
                        <Link
                          href={`/assets/${agent.matchedAssetId}`}
                          className="font-medium text-[#1976D2] hover:underline"
                        >
                          Ver Ativo ITAM →
                        </Link>
                      )}
                      {agent.lastError && (
                        <span className="text-rose-600">Erro: {agent.lastError}</span>
                      )}
                    </div>
                  </div>

                  {canManage && agent.status !== "revoked" && (
                    <div className="flex items-center gap-2">
                      <Button
                        size="sm"
                        variant="secondary"
                        disabled={isPending}
                        onClick={() =>
                          editingAgentId === agent.id
                            ? setEditingAgentId(null)
                            : openPolicyEditor(agent)
                        }
                        className="gap-1 text-xs"
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                        Política
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={isPending}
                        onClick={() => handleRevoke(agent)}
                        className="gap-1 text-xs border-rose-200 text-rose-700 hover:bg-rose-50"
                      >
                        <ShieldOff className="h-3.5 w-3.5" />
                        Revogar
                      </Button>
                    </div>
                  )}
                </div>

                {editingAgentId === agent.id && (
                  <div className="mt-3 border-t border-[#E3EAF2] pt-3 grid grid-cols-1 gap-3 sm:grid-cols-5 items-center text-xs">
                    <div>
                      <label className="block font-medium text-[#4D5E73]">
                        Intervalo (min)
                      </label>
                      <input
                        type="number"
                        min={5}
                        max={1440}
                        value={intervalMinutes}
                        onChange={(e) => setIntervalMinutes(Number(e.target.value))}
                        className="mt-1 w-full rounded border border-[#D4DFEC] px-2 py-1"
                      />
                    </div>
                    <label className="flex items-center gap-1.5">
                      <input
                        type="checkbox"
                        checked={collectHw}
                        onChange={(e) => setCollectHw(e.target.checked)}
                      />
                      Coletar Hardware
                    </label>
                    <label className="flex items-center gap-1.5">
                      <input
                        type="checkbox"
                        checked={collectNet}
                        onChange={(e) => setCollectNet(e.target.checked)}
                      />
                      Coletar Rede
                    </label>
                    <label className="flex items-center gap-1.5">
                      <input
                        type="checkbox"
                        checked={collectSw}
                        onChange={(e) => setCollectSw(e.target.checked)}
                      />
                      Coletar Software (SAM)
                    </label>
                    <div className="flex justify-end gap-2">
                      <Button
                        size="sm"
                        disabled={isPending}
                        onClick={() => handleSavePolicy(agent.id)}
                      >
                        Salvar
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Card className="border border-[#E3EAF2] bg-[#F8FBFF] p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#263445]">
            <Terminal className="h-4 w-4 text-[#1976D2]" />
            Execução Multiplataforma (Python 3.12+ stdlib)
          </div>
          <ul className="mt-2 space-y-1.5 text-xs text-[#607286]">
            <li>
              <strong>Linux:</strong> coleta via <code>/etc/os-release</code>,{" "}
              <code>/proc</code>, <code>/sys/class/dmi/id</code>, <code>ip -j addr</code>,{" "}
              <code>dpkg-query</code>/<code>rpm</code> + template{" "}
              <code>agent/installers/linux-systemd.service</code>.
            </li>
            <li>
              <strong>Windows:</strong> coleta via CIM/Registry + instalador{" "}
              <code>agent/installers/windows-install.ps1</code> (implementado; requer teste em host Windows).
            </li>
            <li>
              <strong>macOS:</strong> coleta via <code>system_profiler</code>/<code>sw_vers</code> +{" "}
              <code>agent/installers/macos-launchd.plist</code> (implementado; requer teste em host macOS).
            </li>
          </ul>
        </Card>

        <Card className="border border-[#E3EAF2] bg-[#F8FBFF] p-4">
          <div className="text-xs font-semibold text-[#263445]">
            Tokens Recentes ({tokens.length})
          </div>
          <div className="mt-2 space-y-1.5">
            {tokens.length === 0 ? (
              <p className="text-xs text-[#7A8CA0]">Nenhum token emitido.</p>
            ) : (
              tokens.slice(0, 5).map((t) => (
                <div
                  key={t.id}
                  className="flex items-center justify-between rounded-lg border border-[#E3EAF2] bg-white px-2.5 py-1.5 text-xs"
                >
                  <div>
                    <span className="font-medium text-[#263445]">{t.label}</span>{" "}
                    <span className="font-mono text-[11px] text-[#7A8CA0]">
                      ({t.tokenPrefix}…)
                    </span>
                  </div>
                  <div className="text-[11px] text-[#607286]">
                    {t.usesCount}/{t.maxUses} usos • expira {formatDateTimeBr(t.expiresAt)}
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
