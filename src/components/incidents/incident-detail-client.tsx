"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Clock,
  Cpu,
  GitBranch,
  Lock,
  MessageSquare,
  PackageCheck,
  Radar,
  Save,
  Send,
  Server,
  UserCheck,
} from "lucide-react";
import {
  IncidentActivityType,
  IncidentRelationshipType,
  IncidentStatus,
} from "@/types/database";
import {
  CHANNEL_LABELS,
  INCIDENT_PRIORITY_META,
  INCIDENT_STATUS_META,
  INCIDENT_TRANSITIONS,
  ORIGIN_LABELS,
  SLA_STATUS_META,
  SUPPORT_GROUPS,
} from "@/modules/incidents/constants";
import { IncidentListRow } from "@/modules/incidents/queries";
import {
  addIncidentActivityAction,
  assignIncidentAction,
  linkRelatedIncidentAction,
  transitionIncidentStatusAction,
  updateIncidentInvestigationAction,
} from "@/modules/incidents/actions";
import { CiOwnerOption } from "@/modules/cmdb/queries";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { FeedbackBanner } from "@/components/shared/feedback-banner";

export function IncidentDetailClient({
  incident,
  activities,
  assignments,
  relationships,
  recurringOnSameCi,
  allIncidents,
  cmdbCi,
  itamAsset,
  samSoftware,
  discoveryResults,
  owners,
  canWrite,
  canAssign,
  canClose,
  canReopen,
  canInternalNotes,
}: {
  incident: IncidentListRow;
  activities: Array<{
    id: string;
    activityType: IncidentActivityType;
    isInternal: boolean;
    body: string;
    authorName: string;
    createdAt: string;
  }>;
  assignments: Array<{
    id: string;
    previousUserName: string;
    newUserName: string;
    previousGroup: string;
    newGroup: string;
    assignedByName: string;
    reason: string | null;
    createdAt: string;
  }>;
  relationships: Array<{
    id: string;
    relationshipType: IncidentRelationshipType;
    otherIncidentId: string;
    otherIncidentNumber: string;
    otherIncidentTitle: string;
    otherIncidentStatus: IncidentStatus;
    notes: string | null;
  }>;
  recurringOnSameCi: IncidentListRow[];
  allIncidents: IncidentListRow[];
  cmdbCi: {
    id: string;
    code: string;
    name: string;
    operational_status: string;
    lifecycle_status: string;
    environment: string;
  } | null;
  itamAsset: {
    id: string;
    asset_tag: string;
    name: string;
    serial_number: string | null;
    site_unit: string | null;
    lifecycle_status: string;
  } | null;
  samSoftware: {
    id: string;
    commercial_name: string;
    publisher: string;
    version: string | null;
    edition: string | null;
  } | null;
  discoveryResults: Array<{
    id: string;
    hostname: string | null;
    ip_address: string | null;
    collected_at: string;
    match_status: string;
  }>;
  owners: CiOwnerOption[];
  canWrite: boolean;
  canAssign: boolean;
  canClose: boolean;
  canReopen: boolean;
  canInternalNotes: boolean;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const [assignedUserId, setAssignedUserId] = useState(
    incident.assignedUserId ?? ""
  );
  const [assignedGroup, setAssignedGroup] = useState(
    incident.assignedGroup ?? ""
  );
  const [assignReason, setAssignReason] = useState("");

  const [symptoms, setSymptoms] = useState(incident.symptoms ?? "");
  const [observedImpact, setObservedImpact] = useState(
    incident.observedImpact ?? ""
  );
  const [diagnosis, setDiagnosis] = useState(incident.diagnosis ?? "");
  const [rootCause, setRootCause] = useState(incident.rootCause ?? "");
  const [actionsTaken, setActionsTaken] = useState(
    incident.actionsTaken ?? ""
  );
  const [resolutionSummary, setResolutionSummary] = useState(
    incident.resolutionSummary ?? ""
  );
  const [technicalNotes, setTechnicalNotes] = useState(
    incident.technicalNotes ?? ""
  );

  const [activityType, setActivityType] = useState<
    "public_comment" | "internal_note" | "technical_note"
  >("public_comment");
  const [activityBody, setActivityBody] = useState("");

  const [relatedTargetId, setRelatedTargetId] = useState("");
  const [relatedType, setRelatedType] =
    useState<IncidentRelationshipType>("related_to");

  const validTransitions = INCIDENT_TRANSITIONS[incident.status].filter((t) => {
    if (t === "closed" && !canClose) return false;
    if (incident.status === "resolved" && t === "in_progress" && !canReopen) {
      return false;
    }
    return true;
  });

  function handleTransition(targetStatus: IncidentStatus) {
    setFeedback(null);
    startTransition(async () => {
      const res = await transitionIncidentStatusAction({
        incidentId: incident.id,
        targetStatus,
        resolutionSummary,
        actionsTaken,
        diagnosis,
        rootCause,
      });
      if (!res.ok) {
        setFeedback({ type: "error", message: res.error });
        return;
      }
      setFeedback({
        type: "success",
        message: `Status alterado para ${INCIDENT_STATUS_META[targetStatus].label}.`,
      });
      router.refresh();
    });
  }

  function handleAssign(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    startTransition(async () => {
      const res = await assignIncidentAction({
        incidentId: incident.id,
        assignedUserId: assignedUserId || null,
        assignedGroup: assignedGroup || null,
        reason: assignReason,
      });
      if (!res.ok) {
        setFeedback({ type: "error", message: res.error });
        return;
      }
      setAssignReason("");
      setFeedback({ type: "success", message: "Atribuição atualizada." });
      router.refresh();
    });
  }

  function handleSaveInvestigation(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    startTransition(async () => {
      const res = await updateIncidentInvestigationAction({
        incidentId: incident.id,
        symptoms,
        observedImpact,
        diagnosis,
        rootCause,
        actionsTaken,
        resolutionSummary,
        technicalNotes,
      });
      if (!res.ok) {
        setFeedback({ type: "error", message: res.error });
        return;
      }
      setFeedback({
        type: "success",
        message: "Investigação e resolução salvas.",
      });
      router.refresh();
    });
  }

  function handleAddActivity(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    startTransition(async () => {
      const res = await addIncidentActivityAction({
        incidentId: incident.id,
        activityType,
        body: activityBody,
      });
      if (!res.ok) {
        setFeedback({ type: "error", message: res.error });
        return;
      }
      setActivityBody("");
      setFeedback({ type: "success", message: "Atividade registrada." });
      router.refresh();
    });
  }

  function handleLinkRelated(e: React.FormEvent) {
    e.preventDefault();
    if (!relatedTargetId) return;
    setFeedback(null);
    startTransition(async () => {
      const res = await linkRelatedIncidentAction({
        sourceIncidentId: incident.id,
        targetIncidentId: relatedTargetId,
        relationshipType: relatedType,
      });
      if (!res.ok) {
        setFeedback({ type: "error", message: res.error });
        return;
      }
      setRelatedTargetId("");
      setFeedback({ type: "success", message: "Incidente relacionado." });
      router.refresh();
    });
  }

  const pMeta = INCIDENT_PRIORITY_META[incident.priority];
  const sMeta = INCIDENT_STATUS_META[incident.status];
  const slaMeta = SLA_STATUS_META[incident.liveSlaStatus];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 rounded-2xl border border-[#E3EAF2] bg-white p-5 shadow-sm lg:flex-row lg:items-center lg:justify-between">
        <div>
          <Link
            href="/incidents"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1976D2] hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Voltar para lista de incidentes
          </Link>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <span className="text-sm font-bold text-[#1976D2]">
              {incident.incidentNumber}
            </span>
            <Badge variant={pMeta.variant}>{pMeta.label}</Badge>
            <Badge variant={sMeta.variant}>{sMeta.label}</Badge>
            <Badge variant={slaMeta.variant}>SLA: {slaMeta.label}</Badge>
          </div>
          <h1 className="mt-1.5 text-xl font-bold text-[#263445]">
            {incident.title}
          </h1>
          <p className="mt-1 text-xs text-[#607286]">
            Solicitante: {incident.requesterName} · Canal:{" "}
            {CHANNEL_LABELS[incident.channel]} · Origem:{" "}
            {ORIGIN_LABELS[incident.origin]} · Categoria: {incident.categoryName}
          </p>
        </div>

        {canWrite && validTransitions.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {validTransitions.map((next) => (
              <Button
                key={next}
                size="sm"
                variant={
                  next === "resolved"
                    ? "primary"
                    : next === "cancelled"
                    ? "outline"
                    : "secondary"
                }
                disabled={isPending}
                onClick={() => handleTransition(next)}
              >
                Mover para {INCIDENT_STATUS_META[next].label}
              </Button>
            ))}
          </div>
        )}
      </div>

      {feedback && (
        <FeedbackBanner variant={feedback.type} message={feedback.message} />
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card className="border-[#E3EAF2] bg-white p-5">
            <h2 className="text-sm font-bold text-[#263445]">
              Descrição do Incidente
            </h2>
            <p className="mt-2 whitespace-pre-wrap text-sm text-[#435366]">
              {incident.description}
            </p>
          </Card>

          <Card className="border-[#E3EAF2] bg-white p-5">
            <h2 className="text-sm font-bold text-[#263445]">
              Investigação e Resolução Técnica
            </h2>
            <form onSubmit={handleSaveInvestigation} className="mt-3 space-y-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-[#607286]">
                    Sintomas
                  </label>
                  <textarea
                    rows={2}
                    disabled={!canWrite}
                    value={symptoms}
                    onChange={(e) => setSymptoms(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] p-2.5 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#607286]">
                    Impacto Observado
                  </label>
                  <textarea
                    rows={2}
                    disabled={!canWrite}
                    value={observedImpact}
                    onChange={(e) => setObservedImpact(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] p-2.5 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#607286]">
                    Diagnóstico
                  </label>
                  <textarea
                    rows={2}
                    disabled={!canWrite}
                    value={diagnosis}
                    onChange={(e) => setDiagnosis(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] p-2.5 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#607286]">
                    Causa Identificada (quando conhecida)
                  </label>
                  <textarea
                    rows={2}
                    disabled={!canWrite}
                    value={rootCause}
                    onChange={(e) => setRootCause(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] p-2.5 text-xs"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#607286]">
                  Ações Executadas
                </label>
                <textarea
                  rows={2}
                  disabled={!canWrite}
                  value={actionsTaken}
                  onChange={(e) => setActionsTaken(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] p-2.5 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#263445]">
                  Solução Aplicada (obrigatória para resolver/encerrar)
                </label>
                <textarea
                  rows={2}
                  disabled={!canWrite}
                  value={resolutionSummary}
                  onChange={(e) => setResolutionSummary(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] p-2.5 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#607286]">
                  Observações Técnicas
                </label>
                <textarea
                  rows={2}
                  disabled={!canWrite}
                  value={technicalNotes}
                  onChange={(e) => setTechnicalNotes(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] p-2.5 text-xs"
                />
              </div>
              {canWrite && (
                <div className="flex justify-end">
                  <Button type="submit" size="sm" disabled={isPending}>
                    <Save className="h-3.5 w-3.5" />
                    Salvar Investigação
                  </Button>
                </div>
              )}
            </form>
          </Card>

          <Card className="border-[#E3EAF2] bg-white p-5">
            <h2 className="flex items-center gap-2 text-sm font-bold text-[#263445]">
              <MessageSquare className="h-4 w-4 text-[#2196F3]" />
              Atividades e Comunicação
            </h2>

            <div className="mt-4 space-y-3">
              {activities.map((a) => (
                <div
                  key={a.id}
                  className={`rounded-xl border p-3 text-xs ${
                    a.isInternal
                      ? "border-amber-200 bg-amber-50/70"
                      : "border-[#E3EAF2] bg-[#F5F9FF]"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[#263445]">
                      {a.authorName}
                    </span>
                    <div className="flex items-center gap-2">
                      {a.isInternal ? (
                        <Badge variant="warning">
                          <Lock className="mr-1 h-3 w-3" />
                          Nota Interna
                        </Badge>
                      ) : (
                        <Badge variant="info">Pública / Sistema</Badge>
                      )}
                      <span className="text-[11px] text-[#7A8CA0]">
                        {new Date(a.createdAt).toLocaleString("pt-BR")}
                      </span>
                    </div>
                  </div>
                  <p className="mt-1.5 whitespace-pre-wrap text-[#435366]">
                    {a.body}
                  </p>
                </div>
              ))}
            </div>

            {canWrite && (
              <form onSubmit={handleAddActivity} className="mt-4 space-y-2">
                <div className="flex gap-2">
                  <select
                    value={activityType}
                    onChange={(e) =>
                      setActivityType(
                        e.target.value as
                          | "public_comment"
                          | "internal_note"
                          | "technical_note"
                      )
                    }
                    className="rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-3 py-1.5 text-xs"
                  >
                    <option value="public_comment">
                      Atualização visível ao solicitante
                    </option>
                    {canInternalNotes && (
                      <option value="internal_note">
                        Comentário interno (oculto ao solicitante)
                      </option>
                    )}
                    {canInternalNotes && (
                      <option value="technical_note">
                        Nota técnica (interna)
                      </option>
                    )}
                  </select>
                </div>
                <textarea
                  rows={2}
                  value={activityBody}
                  onChange={(e) => setActivityBody(e.target.value)}
                  placeholder="Escreva uma atualização ou nota..."
                  className="w-full rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] p-2.5 text-xs"
                />
                <div className="flex justify-end">
                  <Button type="submit" size="sm" disabled={isPending}>
                    <Send className="h-3.5 w-3.5" />
                    Registrar Atividade
                  </Button>
                </div>
              </form>
            )}
          </Card>
        </div>

        <div className="space-y-6">
          <Card className="border-[#E3EAF2] bg-white p-5">
            <h3 className="flex items-center gap-2 text-sm font-bold text-[#263445]">
              <Clock className="h-4 w-4 text-[#2196F3]" />
              SLA e Prazos
            </h3>
            <div className="mt-3 space-y-2 text-xs text-[#435366]">
              <div>
                Política:{" "}
                <span className="font-semibold">
                  {incident.slaPolicyName ?? "Padrão por prioridade"}
                </span>
              </div>
              <div>
                1ª Resposta limite:{" "}
                <span className="font-semibold">
                  {incident.firstResponseDueAt
                    ? new Date(incident.firstResponseDueAt).toLocaleString("pt-BR")
                    : "—"}
                </span>
              </div>
              <div>
                Resolução limite:{" "}
                <span className="font-semibold">
                  {incident.resolutionDueAt
                    ? new Date(incident.resolutionDueAt).toLocaleString("pt-BR")
                    : "—"}
                </span>
              </div>
              <div>
                Tempo decorrido:{" "}
                <span className="font-semibold">
                  {incident.elapsedMinutes} min
                </span>
              </div>
              <div>
                Reaberturas:{" "}
                <span className="font-semibold">{incident.reopenedCount}</span>
              </div>
            </div>
          </Card>

          <Card className="border-[#E3EAF2] bg-white p-5">
            <h3 className="flex items-center gap-2 text-sm font-bold text-[#263445]">
              <UserCheck className="h-4 w-4 text-[#2196F3]" />
              Atribuição
            </h3>
            <form onSubmit={handleAssign} className="mt-3 space-y-2.5">
              <select
                disabled={!canAssign}
                value={assignedGroup}
                onChange={(e) => setAssignedGroup(e.target.value)}
                className="w-full rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-3 py-2 text-xs"
              >
                <option value="">Sem grupo</option>
                {SUPPORT_GROUPS.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
              <select
                disabled={!canAssign}
                value={assignedUserId}
                onChange={(e) => setAssignedUserId(e.target.value)}
                className="w-full rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-3 py-2 text-xs"
              >
                <option value="">Não atribuído</option>
                {owners.map((o) => (
                  <option key={o.userId} value={o.userId}>
                    {o.fullName || o.email}
                  </option>
                ))}
              </select>
              {canAssign && (
                <>
                  <input
                    type="text"
                    value={assignReason}
                    onChange={(e) => setAssignReason(e.target.value)}
                    placeholder="Motivo da atribuição (opcional)"
                    className="w-full rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-3 py-2 text-xs"
                  />
                  <Button
                    type="submit"
                    size="sm"
                    className="w-full"
                    disabled={isPending}
                  >
                    Salvar Atribuição
                  </Button>
                </>
              )}
            </form>
            {assignments.length > 0 && (
              <div className="mt-3 space-y-1.5 border-t border-[#E3EAF2] pt-2 text-[11px] text-[#607286]">
                {assignments.slice(0, 4).map((as) => (
                  <div key={as.id}>
                    {as.newUserName} ({as.newGroup}) —{" "}
                    {new Date(as.createdAt).toLocaleDateString("pt-BR")}
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card className="border-[#E3EAF2] bg-white p-5 space-y-3">
            <h3 className="text-sm font-bold text-[#263445]">
              Integração CMDB · ITAM · SAM · Discovery
            </h3>
            <div className="space-y-2 text-xs">
              <div className="rounded-lg bg-[#F5F9FF] p-2.5">
                <div className="flex items-center gap-1.5 font-semibold text-[#1976D2]">
                  <Cpu className="h-3.5 w-3.5" />
                  CMDB (CI)
                </div>
                {cmdbCi ? (
                  <Link
                    href={`/cmdb/${cmdbCi.id}`}
                    className="mt-1 block text-[#263445] hover:underline"
                  >
                    {cmdbCi.code} — {cmdbCi.name} ({cmdbCi.operational_status})
                  </Link>
                ) : (
                  <span className="text-[#7A8CA0]">Nenhum CI vinculado</span>
                )}
              </div>

              <div className="rounded-lg bg-[#F5F9FF] p-2.5">
                <div className="flex items-center gap-1.5 font-semibold text-[#1976D2]">
                  <Server className="h-3.5 w-3.5" />
                  ITAM (Ativo Patrimonial)
                </div>
                {itamAsset ? (
                  <Link
                    href={`/assets/${itamAsset.id}`}
                    className="mt-1 block text-[#263445] hover:underline"
                  >
                    {itamAsset.asset_tag} — {itamAsset.name}
                  </Link>
                ) : (
                  <span className="text-[#7A8CA0]">Nenhum ativo vinculado</span>
                )}
              </div>

              <div className="rounded-lg bg-[#F5F9FF] p-2.5">
                <div className="flex items-center gap-1.5 font-semibold text-[#1976D2]">
                  <PackageCheck className="h-3.5 w-3.5" />
                  SAM (Software)
                </div>
                {samSoftware ? (
                  <div className="mt-1 text-[#263445]">
                    {samSoftware.commercial_name} ({samSoftware.publisher}{" "}
                    {samSoftware.version ?? ""})
                  </div>
                ) : (
                  <span className="text-[#7A8CA0]">Nenhum software vinculado</span>
                )}
              </div>

              <div className="rounded-lg bg-[#F5F9FF] p-2.5">
                <div className="flex items-center gap-1.5 font-semibold text-[#1976D2]">
                  <Radar className="h-3.5 w-3.5" />
                  Discovery ({discoveryResults.length})
                </div>
                {discoveryResults.length === 0 ? (
                  <span className="text-[#7A8CA0]">
                    Sem coletas recentes para o CI
                  </span>
                ) : (
                  discoveryResults.map((d) => (
                    <div key={d.id} className="mt-1 text-[#263445]">
                      {d.hostname ?? d.ip_address ?? "Coleta"} ·{" "}
                      {new Date(d.collected_at).toLocaleDateString("pt-BR")}
                    </div>
                  ))
                )}
              </div>
            </div>
          </Card>

          <Card className="border-[#E3EAF2] bg-white p-5 space-y-3">
            <h3 className="flex items-center gap-2 text-sm font-bold text-[#263445]">
              <GitBranch className="h-4 w-4 text-[#2196F3]" />
              Incidentes Relacionados
            </h3>
            {relationships.map((r) => (
              <Link
                key={r.id}
                href={`/incidents/${r.otherIncidentId}`}
                className="block rounded-lg bg-[#F5F9FF] px-3 py-2 text-xs hover:bg-[#E3F2FD]"
              >
                <span className="font-semibold text-[#1976D2]">
                  {r.otherIncidentNumber}
                </span>{" "}
                — {r.otherIncidentTitle}
              </Link>
            ))}

            {recurringOnSameCi.length > 0 && (
              <div className="pt-1 text-xs">
                <p className="font-semibold text-amber-700">
                  Possível recorrência no mesmo CI:
                </p>
                {recurringOnSameCi.map((rec) => (
                  <Link
                    key={rec.id}
                    href={`/incidents/${rec.id}`}
                    className="mt-1 block text-[#1976D2] hover:underline"
                  >
                    {rec.incidentNumber} — {rec.title}
                  </Link>
                ))}
              </div>
            )}

            {canWrite && allIncidents.length > 0 && (
              <form onSubmit={handleLinkRelated} className="space-y-2 pt-2">
                <select
                  value={relatedTargetId}
                  onChange={(e) => setRelatedTargetId(e.target.value)}
                  className="w-full rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-2.5 py-1.5 text-xs"
                >
                  <option value="">Selecionar incidente...</option>
                  {allIncidents.map((i) => (
                    <option key={i.id} value={i.id}>
                      {i.incidentNumber} — {i.title}
                    </option>
                  ))}
                </select>
                <select
                  value={relatedType}
                  onChange={(e) =>
                    setRelatedType(e.target.value as IncidentRelationshipType)
                  }
                  className="w-full rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-2.5 py-1.5 text-xs"
                >
                  <option value="related_to">Relacionado a</option>
                  <option value="duplicate_of">Duplicado de</option>
                  <option value="recurring_with">Recorrente com</option>
                  <option value="parent_of">Principal de</option>
                  <option value="child_of">Filho de</option>
                </select>
                <Button
                  type="submit"
                  size="sm"
                  variant="secondary"
                  className="w-full"
                  disabled={isPending || !relatedTargetId}
                >
                  Vincular Incidente
                </Button>
              </form>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
