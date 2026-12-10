"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Copy,
  KeyRound,
  Power,
  Send,
  ShieldOff,
  Webhook,
} from "lucide-react";
import type {
  ApiKeyDto,
  WebhookDeliveryDto,
  WebhookDto,
} from "@/modules/settings/queries";
import {
  createApiKeyAction,
  createWebhookAction,
  revokeApiKeyAction,
  testWebhookDeliveryAction,
  toggleWebhookAction,
} from "@/modules/settings/actions";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

const AVAILABLE_SCOPES = [
  "cmdb:read",
  "cmdb:write",
  "assets:read",
  "incidents:read",
  "incidents:write",
  "discovery:read",
];

const AVAILABLE_EVENTS = [
  "incident.created",
  "incident.resolved",
  "change.approved",
  "ci.updated",
  "agent.inventory_received",
];

export function SettingsIntegrationsTab({
  apiKeys,
  webhooks,
  deliveries,
  canManage,
  onFeedback,
}: {
  apiKeys: ApiKeyDto[];
  webhooks: WebhookDto[];
  deliveries: WebhookDeliveryDto[];
  canManage: boolean;
  onFeedback: (fb: { type: "success" | "error"; message: string } | null) => void;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  // API Key form
  const [keyName, setKeyName] = useState("");
  const [keyDesc, setKeyDesc] = useState("");
  const [keyExpiresDays, setKeyExpiresDays] = useState(90);
  const [keyScopes, setKeyScopes] = useState<string[]>(["cmdb:read"]);
  const [createdKeySecret, setCreatedKeySecret] = useState<string | null>(null);

  // Webhook form
  const [whName, setWhName] = useState("");
  const [whUrl, setWhUrl] = useState("");
  const [whEvents, setWhEvents] = useState<string[]>(["incident.created"]);
  const [createdWhSecret, setCreatedWhSecret] = useState<string | null>(null);

  function toggleScope(scope: string) {
    setKeyScopes((prev) =>
      prev.includes(scope) ? prev.filter((s) => s !== scope) : [...prev, scope]
    );
  }

  function toggleEvent(ev: string) {
    setWhEvents((prev) =>
      prev.includes(ev) ? prev.filter((e) => e !== ev) : [...prev, ev]
    );
  }

  function handleCreateApiKey(e: React.FormEvent) {
    e.preventDefault();
    onFeedback(null);
    startTransition(async () => {
      const res = await createApiKeyAction({
        name: keyName,
        description: keyDesc,
        scopes: keyScopes,
        expiresDays: keyExpiresDays,
      });
      if (!res.ok) {
        onFeedback({ type: "error", message: res.error });
        return;
      }
      setCreatedKeySecret(res.rawKey);
      setKeyName("");
      setKeyDesc("");
      onFeedback({
        type: "success",
        message: "API Key gerada. Copie o segredo agora; ele não será exibido novamente.",
      });
      router.refresh();
    });
  }

  function handleRevokeKey(id: string) {
    onFeedback(null);
    startTransition(async () => {
      const res = await revokeApiKeyAction(id);
      if (!res.ok) {
        onFeedback({ type: "error", message: res.error });
        return;
      }
      onFeedback({ type: "success", message: "API Key revogada com sucesso." });
      router.refresh();
    });
  }

  function handleCreateWebhook(e: React.FormEvent) {
    e.preventDefault();
    onFeedback(null);
    startTransition(async () => {
      const res = await createWebhookAction({
        name: whName,
        endpointUrl: whUrl,
        events: whEvents,
      });
      if (!res.ok) {
        onFeedback({ type: "error", message: res.error });
        return;
      }
      setCreatedWhSecret(res.rawSecret);
      setWhName("");
      setWhUrl("");
      onFeedback({
        type: "success",
        message: "Webhook cadastrado com assinatura HMAC-SHA256.",
      });
      router.refresh();
    });
  }

  function handleToggleWebhook(wh: WebhookDto) {
    onFeedback(null);
    startTransition(async () => {
      const res = await toggleWebhookAction(wh.id, !wh.isActive);
      if (!res.ok) {
        onFeedback({ type: "error", message: res.error });
        return;
      }
      router.refresh();
    });
  }

  function handleTestWebhook(id: string) {
    onFeedback(null);
    startTransition(async () => {
      const res = await testWebhookDeliveryAction(id);
      if (!res.ok) {
        onFeedback({ type: "error", message: res.error });
        return;
      }
      onFeedback({
        type: res.deliveryStatus === "success" ? "success" : "error",
        message:
          res.deliveryStatus === "success"
            ? `Entrega de teste bem-sucedida (HTTP ${res.httpStatus}, ${res.durationMs} ms).`
            : `Falha na entrega (${res.errorMessage ?? `HTTP ${res.httpStatus}`}).`,
      });
      router.refresh();
    });
  }

  return (
    <div className="space-y-6">
      {/* A. API Keys */}
      <div className="rounded-xl border border-[#E3EAF2] bg-[#F8FBFF] p-4 space-y-4">
        <div>
          <h3 className="text-sm font-semibold text-[#263445] flex items-center gap-1.5">
            <KeyRound className="h-4 w-4 text-[#2196F3]" />
            API Keys da Organização ({apiKeys.length})
          </h3>
          <p className="text-xs text-[#607286]">
            Chaves são armazenadas exclusivamente por hash SHA-256 e nunca gravadas em logs.
          </p>
        </div>

        {canManage && (
          <form onSubmit={handleCreateApiKey} className="space-y-3 rounded-lg bg-white p-4 border border-[#E3EAF2]">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-medium text-[#4D5E73]">Nome</label>
                <input
                  type="text"
                  required
                  value={keyName}
                  onChange={(e) => setKeyName(e.target.value)}
                  placeholder="Ex: Integração SIEM"
                  className="mt-1 w-full rounded-lg border border-[#D4DFEC] px-2.5 py-1.5 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4D5E73]">Descrição</label>
                <input
                  type="text"
                  value={keyDesc}
                  onChange={(e) => setKeyDesc(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#D4DFEC] px-2.5 py-1.5 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4D5E73]">Expiração (dias)</label>
                <input
                  type="number"
                  min={1}
                  max={365}
                  value={keyExpiresDays}
                  onChange={(e) => setKeyExpiresDays(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-[#D4DFEC] px-2.5 py-1.5 text-xs"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-medium text-[#4D5E73]">Escopos:</span>
              {AVAILABLE_SCOPES.map((sc) => (
                <button
                  key={sc}
                  type="button"
                  onClick={() => toggleScope(sc)}
                  className={`rounded px-2 py-1 font-mono text-[11px] cursor-pointer ${
                    keyScopes.includes(sc)
                      ? "bg-[#2196F3] text-white"
                      : "bg-[#F0F5FB] text-[#607286]"
                  }`}
                >
                  {sc}
                </button>
              ))}
              <div className="ml-auto">
                <Button type="submit" size="sm" disabled={isPending}>
                  Gerar API Key
                </Button>
              </div>
            </div>

            {createdKeySecret && (
              <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-950 flex items-center justify-between gap-2">
                <span className="font-mono break-all flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0" />
                  {createdKeySecret}
                </span>
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() => navigator.clipboard?.writeText(createdKeySecret)}
                >
                  <Copy className="h-3.5 w-3.5" />
                </Button>
              </div>
            )}
          </form>
        )}

        <div className="space-y-2">
          {apiKeys.map((k) => (
            <div
              key={k.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#E3EAF2] bg-white px-3.5 py-2.5 text-xs"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-[#263445]">{k.name}</span>
                  <span className="font-mono text-[11px] text-[#7A8CA0]">{k.keyPrefix}…</span>
                  <Badge variant={k.revokedAt ? "danger" : "success"}>
                    {k.revokedAt ? "Revogada" : "Ativa"}
                  </Badge>
                </div>
                <div className="mt-0.5 text-[#607286]">
                  Escopos: {k.scopes.join(", ")} • Criada:{" "}
                  {new Date(k.createdAt).toLocaleDateString("pt-BR")}
                </div>
              </div>
              {canManage && !k.revokedAt && (
                <Button
                  size="sm"
                  variant="outline"
                  disabled={isPending}
                  onClick={() => handleRevokeKey(k.id)}
                  className="text-xs border-rose-200 text-rose-700 hover:bg-rose-50"
                >
                  <ShieldOff className="h-3.5 w-3.5 mr-1" />
                  Revogar
                </Button>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* B. Webhooks */}
      <div className="rounded-xl border border-[#E3EAF2] bg-[#F8FBFF] p-4 space-y-4">
        <div>
          <h3 className="text-sm font-semibold text-[#263445] flex items-center gap-1.5">
            <Webhook className="h-4 w-4 text-[#2196F3]" />
            Webhooks Assinados (HMAC-SHA256 &amp; Proteção SSRF)
          </h3>
          <p className="text-xs text-[#607286]">
            Apenas URLs HTTPS públicas são permitidas. Endereços internos, loopback e privados são bloqueados no servidor.
          </p>
        </div>

        {canManage && (
          <form onSubmit={handleCreateWebhook} className="space-y-3 rounded-lg bg-white p-4 border border-[#E3EAF2]">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-[#4D5E73]">Nome</label>
                <input
                  type="text"
                  required
                  value={whName}
                  onChange={(e) => setWhName(e.target.value)}
                  placeholder="Ex: Notificador NOC"
                  className="mt-1 w-full rounded-lg border border-[#D4DFEC] px-2.5 py-1.5 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4D5E73]">Endpoint HTTPS</label>
                <input
                  type="url"
                  required
                  value={whUrl}
                  onChange={(e) => setWhUrl(e.target.value)}
                  placeholder="https://hooks.exemplo.com/ecmdb"
                  className="mt-1 w-full rounded-lg border border-[#D4DFEC] px-2.5 py-1.5 text-xs"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-medium text-[#4D5E73]">Eventos:</span>
              {AVAILABLE_EVENTS.map((ev) => (
                <button
                  key={ev}
                  type="button"
                  onClick={() => toggleEvent(ev)}
                  className={`rounded px-2 py-1 font-mono text-[11px] cursor-pointer ${
                    whEvents.includes(ev)
                      ? "bg-[#2196F3] text-white"
                      : "bg-[#F0F5FB] text-[#607286]"
                  }`}
                >
                  {ev}
                </button>
              ))}
              <div className="ml-auto">
                <Button type="submit" size="sm" disabled={isPending}>
                  Cadastrar Webhook
                </Button>
              </div>
            </div>

            {createdWhSecret && (
              <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-950">
                Segredo HMAC (copie agora): <code className="font-mono">{createdWhSecret}</code>
              </div>
            )}
          </form>
        )}

        <div className="space-y-2">
          {webhooks.map((wh) => (
            <div
              key={wh.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#E3EAF2] bg-white px-3.5 py-2.5 text-xs"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-[#263445]">{wh.name}</span>
                  <Badge variant={wh.isActive ? "success" : "neutral"}>
                    {wh.isActive ? "Ativo" : "Inativo"}
                  </Badge>
                </div>
                <div className="mt-0.5 font-mono text-[11px] text-[#607286]">
                  {wh.endpointUrl}
                </div>
              </div>
              {canManage && (
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={isPending}
                    onClick={() => handleTestWebhook(wh.id)}
                    className="gap-1 text-xs"
                  >
                    <Send className="h-3.5 w-3.5" />
                    Testar Entrega
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={isPending}
                    onClick={() => handleToggleWebhook(wh)}
                    className="gap-1 text-xs"
                  >
                    <Power className="h-3.5 w-3.5" />
                    {wh.isActive ? "Desativar" : "Ativar"}
                  </Button>
                </div>
              )}
            </div>
          ))}
        </div>

        {deliveries.length > 0 && (
          <div className="space-y-1.5 pt-2">
            <div className="text-xs font-semibold text-[#263445]">
              Histórico Real de Entregas ({deliveries.length})
            </div>
            {deliveries.slice(0, 8).map((d) => (
              <div
                key={d.id}
                className="flex items-center justify-between rounded border border-[#E3EAF2] bg-white px-3 py-1.5 text-[11px]"
              >
                <span>
                  <Badge variant={d.status === "success" ? "success" : "danger"}>
                    {d.status}
                  </Badge>{" "}
                  <strong>{d.eventType}</strong> • HTTP {d.httpStatus ?? "—"} ({d.durationMs ?? 0} ms)
                  {d.errorMessage ? ` — ${d.errorMessage}` : ""}
                </span>
                <span className="text-[#7A8CA0]">
                  {new Date(d.createdAt).toLocaleString("pt-BR")}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
