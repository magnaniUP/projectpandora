"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Clock,
  Cpu,
  History,
  Package,
  Plus,
} from "lucide-react";
import { CiCriticality, ServiceCatalogStatus } from "@/types/database";
import {
  OFFERING_STATUS_META,
  SERVICE_SCOPE_LABELS,
  SERVICE_STATUS_META,
  SERVICE_TRANSITIONS,
} from "@/modules/services/constants";
import {
  ServiceCatalogRow,
  ServiceOfferingRow,
} from "@/modules/services/queries";
import {
  createServiceOfferingAction,
  transitionServiceStatusAction,
} from "@/modules/services/actions";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { FeedbackBanner } from "@/components/shared/feedback-banner";

export function ServiceDetailClient({
  service,
  offerings,
  slaPolicies,
  history,
  relatedIncidents,
  relatedProblems,
  relatedChanges,
  relatedArticles,
  ciRelationshipsCount,
  canWrite,
  canPublish,
}: {
  service: ServiceCatalogRow;
  offerings: ServiceOfferingRow[];
  slaPolicies: Array<{ id: string; label: string }>;
  history: Array<{
    id: string;
    previousStatus: string | null;
    newStatus: string;
    notes: string | null;
    actorName: string;
    createdAt: string;
  }>;
  relatedIncidents: Array<{ id: string; incident_number: string; title: string }>;
  relatedProblems: Array<{ id: string; problem_number: string; title: string }>;
  relatedChanges: Array<{ id: string; change_number: string; title: string }>;
  relatedArticles: Array<{ id: string; article_number: string; title: string }>;
  ciRelationshipsCount: number;
  canWrite: boolean;
  canPublish: boolean;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const [offName, setOffName] = useState("");
  const [offAudience, setOffAudience] = useState("Todos os colaboradores");
  const [offHours, setOffHours] = useState("Seg-Sex 08h-18h");
  const [offCrit, setOffCrit] = useState<CiCriticality>("medium");
  const [offSlaId, setOffSlaId] = useState("");
  const [offPublish, setOffPublish] = useState(true);

  const validTransitions = SERVICE_TRANSITIONS[service.status].filter((t) => {
    if (
      (t === "published" || t === "suspended" || t === "discontinued") &&
      !canPublish
    ) {
      return false;
    }
    return true;
  });

  function runAction(fn: () => Promise<{ ok: boolean; error?: string }>, msg: string) {
    setFeedback(null);
    startTransition(async () => {
      const res = await fn();
      if (!res.ok) {
        setFeedback({ type: "error", message: res.error ?? "Erro na operação." });
        return;
      }
      setFeedback({ type: "success", message: msg });
      router.refresh();
    });
  }

  const stMeta = SERVICE_STATUS_META[service.status];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 rounded-2xl border border-[#E3EAF2] bg-white p-5 shadow-sm lg:flex-row lg:items-center lg:justify-between">
        <div>
          <Link
            href="/services"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1976D2] hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Voltar para Catálogo de Serviços
          </Link>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <span className="text-sm font-bold text-[#1976D2]">
              {service.serviceCode}
            </span>
            <Badge variant={stMeta.variant}>{stMeta.label}</Badge>
            <Badge variant="info">
              {SERVICE_SCOPE_LABELS[service.serviceScope]}
            </Badge>
          </div>
          <h1 className="mt-1.5 text-xl font-bold text-[#263445]">
            {service.name}
          </h1>
          <p className="mt-1 text-xs text-[#607286]">
            {service.categoryName} · Público: {service.targetAudience} · Equipe:{" "}
            {service.supportTeam ?? "—"}
          </p>
        </div>

        {canWrite && validTransitions.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {validTransitions.map((next: ServiceCatalogStatus) => (
              <Button
                key={next}
                size="sm"
                variant={next === "published" ? "primary" : "secondary"}
                disabled={isPending}
                onClick={() =>
                  runAction(
                    () =>
                      transitionServiceStatusAction({
                        serviceId: service.id,
                        targetStatus: next,
                      }),
                    `Status alterado para ${SERVICE_STATUS_META[next].label}.`
                  )
                }
              >
                {SERVICE_STATUS_META[next].label}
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
          <Card className="border-[#E3EAF2] bg-white p-5 space-y-2">
            <h2 className="text-sm font-bold text-[#263445]">
              Descrição e Informações Operacionais
            </h2>
            <p className="text-sm text-[#435366]">{service.shortDescription}</p>
            {service.detailedDescription && (
              <p className="text-xs text-[#607286]">
                {service.detailedDescription}
              </p>
            )}
            <div className="grid grid-cols-1 gap-2 pt-2 text-xs sm:grid-cols-2">
              <div className="rounded-lg bg-[#F5F9FF] p-2.5">
                <strong>Operação:</strong> {service.operationHours ?? "—"}
              </div>
              <div className="rounded-lg bg-[#F5F9FF] p-2.5">
                <strong>Suporte:</strong> {service.supportHours ?? "—"}
              </div>
              <div className="rounded-lg bg-[#F5F9FF] p-2.5">
                <strong>Canal:</strong> {service.supportChannel ?? "—"}
              </div>
              <div className="rounded-lg bg-[#F5F9FF] p-2.5">
                <strong>Disponibilidade configurada:</strong>{" "}
                {service.configuredAvailability ?? "—"}
              </div>
            </div>
          </Card>

          <Card className="border-[#E3EAF2] bg-white p-5 space-y-3">
            <h2 className="flex items-center gap-2 text-sm font-bold text-[#263445]">
              <Package className="h-4 w-4 text-[#2196F3]" />
              Ofertas de Serviço ({offerings.length})
            </h2>
            <div className="space-y-2">
              {offerings.length === 0 ? (
                <p className="text-xs text-[#7A8CA0]">
                  Nenhuma oferta cadastrada para este serviço.
                </p>
              ) : (
                offerings.map((o) => {
                  const om = OFFERING_STATUS_META[o.status];
                  return (
                    <div
                      key={o.id}
                      className="rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] p-3 text-xs space-y-1"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-[#263445]">{o.name}</span>
                        <Badge variant={om.variant}>{om.label}</Badge>
                      </div>
                      <div className="text-[#435366]">
                        Público: {o.eligibleAudience} · Horário: {o.supportHours} ·
                        Canal: {o.supportChannel}
                      </div>
                      {o.slaPolicyName && (
                        <div className="text-[#1976D2] font-semibold">
                          SLA vinculado: {o.slaPolicyName}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>

            {canWrite && (
              <div className="border-t border-[#E3EAF2] pt-3 space-y-2">
                <p className="text-xs font-semibold text-[#263445]">
                  Adicionar Oferta
                </p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 text-xs">
                  <input
                    type="text"
                    value={offName}
                    onChange={(e) => setOffName(e.target.value)}
                    placeholder="Nome da oferta *"
                    className="rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-3 py-1.5"
                  />
                  <input
                    type="text"
                    value={offAudience}
                    onChange={(e) => setOffAudience(e.target.value)}
                    placeholder="Público elegível"
                    className="rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-3 py-1.5"
                  />
                  <input
                    type="text"
                    value={offHours}
                    onChange={(e) => setOffHours(e.target.value)}
                    placeholder="Horário atendimento"
                    className="rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-3 py-1.5"
                  />
                </div>
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <select
                    value={offCrit}
                    onChange={(e) => setOffCrit(e.target.value as CiCriticality)}
                    className="rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-2.5 py-1.5"
                  >
                    <option value="critical">Crítica</option>
                    <option value="high">Alta</option>
                    <option value="medium">Média</option>
                    <option value="low">Baixa</option>
                  </select>
                  <select
                    value={offSlaId}
                    onChange={(e) => setOffSlaId(e.target.value)}
                    className="rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-2.5 py-1.5"
                  >
                    <option value="">SLA (opcional)</option>
                    {slaPolicies.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={offPublish}
                      onChange={(e) => setOffPublish(e.target.checked)}
                      className="accent-[#2196F3]"
                    />
                    <span>Publicar</span>
                  </label>
                  <Button
                    size="sm"
                    disabled={isPending || !offName.trim()}
                    onClick={() => {
                      runAction(
                        () =>
                          createServiceOfferingAction({
                            serviceId: service.id,
                            name: offName,
                            eligibleAudience: offAudience,
                            supportHours: offHours,
                            criticality: offCrit,
                            slaPolicyId: offSlaId || undefined,
                            publishImmediately: offPublish,
                          }),
                        "Oferta adicionada."
                      );
                      setOffName("");
                    }}
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Adicionar Oferta
                  </Button>
                </div>
              </div>
            )}
          </Card>
        </div>

        <div className="space-y-6">
          <Card className="border-[#E3EAF2] bg-white p-5 space-y-2 text-xs">
            <h3 className="flex items-center gap-2 text-sm font-bold text-[#263445]">
              <Cpu className="h-4 w-4 text-[#2196F3]" />
              CMDB & Módulos ITSM
            </h3>
            <div>
              <strong>CI CMDB:</strong>{" "}
              {service.ciId ? (
                <Link
                  href={`/cmdb/${service.ciId}`}
                  className="text-[#1976D2] hover:underline"
                >
                  {service.ciLabel} ({ciRelationshipsCount} rel.)
                </Link>
              ) : (
                "Nenhum CI vinculado"
              )}
            </div>
            <div>
              <strong>Incidentes ({relatedIncidents.length}):</strong>{" "}
              {relatedIncidents.map((i) => i.incident_number).join(", ") || "Nenhum"}
            </div>
            <div>
              <strong>Problemas ({relatedProblems.length}):</strong>{" "}
              {relatedProblems.map((p) => p.problem_number).join(", ") || "Nenhum"}
            </div>
            <div>
              <strong>Mudanças ({relatedChanges.length}):</strong>{" "}
              {relatedChanges.map((c) => c.change_number).join(", ") || "Nenhuma"}
            </div>
            <div>
              <strong>Artigos KB ({relatedArticles.length}):</strong>{" "}
              {relatedArticles.map((a) => a.article_number).join(", ") || "Nenhum"}
            </div>
          </Card>

          <Card className="border-[#E3EAF2] bg-white p-5 space-y-2">
            <h3 className="flex items-center gap-2 text-sm font-bold text-[#263445]">
              <History className="h-4 w-4 text-[#2196F3]" />
              Histórico ({history.length})
            </h3>
            <div className="space-y-2 text-xs max-h-60 overflow-y-auto">
              {history.map((h) => (
                <div key={h.id} className="rounded-lg bg-[#F5F9FF] p-2">
                  <div className="font-semibold text-[#263445]">
                    {h.actorName}: {h.previousStatus ?? "—"} → {h.newStatus}
                  </div>
                  <div className="inline-flex items-center gap-1 text-[11px] text-[#7A8CA0]">
                    <Clock className="h-3 w-3" />
                    {new Date(h.createdAt).toLocaleString("pt-BR")}
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
