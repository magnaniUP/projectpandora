"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  ClipboardCheck,
  ListChecks,
  Plus,
  RotateCcw,
  Save,
  ShieldAlert,
  UserCheck,
} from "lucide-react";
import {
  ChangeApprovalDecision,
  ChangeApproverRole,
  ChangePirOutcome,
  ChangeRiskLevel,
  ChangeStatus,
  ChangeTaskStatus,
  ChangeType,
  IncidentImpact,
} from "@/types/database";
import {
  APPROVAL_DECISION_META,
  APPROVER_ROLE_LABELS,
  CHANGE_RISK_META,
  CHANGE_STATUS_META,
  CHANGE_TASK_STATUS_META,
  CHANGE_TRANSITIONS,
  CHANGE_TYPE_META,
  PIR_OUTCOME_LABELS,
} from "@/modules/changes/constants";
import { SUPPORT_GROUPS } from "@/modules/incidents/constants";
import {
  addChangeTaskAction,
  decideChangeApprovalAction,
  saveChangeRiskAction,
  savePirAction,
  saveRollbackPlanAction,
  transitionChangeStatusAction,
  updateChangeTaskStatusAction,
} from "@/modules/changes/actions";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { FeedbackBanner } from "@/components/shared/feedback-banner";

export function ChangeDetailClient({
  change,
  riskAssessment,
  tasks,
  rollbackPlan,
  approvals,
  linkedCis,
  linkedIncidents,
  linkedProblems,
  pirRecord,
  activities,
  canWrite,
  canApprove,
}: {
  change: {
    id: string;
    changeNumber: string;
    title: string;
    description: string;
    changeType: ChangeType;
    reason: string;
    categoryName: string;
    affectedService: string | null;
    environment: string;
    riskLevel: ChangeRiskLevel;
    status: ChangeStatus;
    requesterName: string;
    assignedUserName: string | null;
    executorGroup: string | null;
    plannedStartAt: string | null;
    plannedEndAt: string | null;
    hasScheduleConflict: boolean;
  };
  riskAssessment: {
    operationalImpact: IncidentImpact;
    financialImpact: IncidentImpact;
    securityImpact: IncidentImpact;
    availabilityImpact: IncidentImpact;
    performanceImpact: IncidentImpact;
    affectedCisCount: number;
    dependentServicesCount: number;
    affectedUsersEstimate: number;
    technicalComplexity: IncidentImpact;
    downtimeExpected: boolean;
    calculatedRisk: ChangeRiskLevel;
    contributingFactors: string[];
  } | null;
  tasks: Array<{
    id: string;
    stepOrder: number;
    title: string;
    executorGroup: string | null;
    estimatedMinutes: number;
    status: ChangeTaskStatus;
  }>;
  rollbackPlan: {
    description: string;
    triggerConditions: string;
    procedures: string;
    responsibleName: string;
    estimatedMinutes: number;
  } | null;
  approvals: Array<{
    id: string;
    approverRole: ChangeApproverRole;
    approverName: string;
    decision: ChangeApprovalDecision;
    comments: string | null;
  }>;
  linkedCis: Array<{ id: string; code: string; name: string }>;
  linkedIncidents: Array<{ id: string; incident_number: string; title: string }>;
  linkedProblems: Array<{ id: string; problem_number: string; title: string }>;
  pirRecord: {
    outcome: ChangePirOutcome;
    objectivesAchieved: boolean;
    planDeviations: string;
    rollbackNeeded: boolean;
    lessonsLearned: string;
    recommendations: string;
  } | null;
  activities: Array<{
    id: string;
    body: string;
    authorName: string;
    createdAt: string;
  }>;
  canWrite: boolean;
  canApprove: boolean;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  // Risk state
  const [opImpact, setOpImpact] = useState<IncidentImpact>(
    riskAssessment?.operationalImpact ?? "medium"
  );
  const [secImpact, setSecImpact] = useState<IncidentImpact>(
    riskAssessment?.securityImpact ?? "low"
  );
  const [availImpact, setAvailImpact] = useState<IncidentImpact>(
    riskAssessment?.availabilityImpact ?? "medium"
  );
  const [complexity, setComplexity] = useState<IncidentImpact>(
    riskAssessment?.technicalComplexity ?? "medium"
  );
  const [downtime, setDowntime] = useState(
    riskAssessment?.downtimeExpected ?? false
  );

  // Task state
  const [taskTitle, setTaskTitle] = useState("");
  const [taskGroup, setTaskGroup] = useState("");

  // Rollback state
  const [rbDesc, setRbDesc] = useState(rollbackPlan?.description ?? "");
  const [rbCond, setRbCond] = useState(rollbackPlan?.triggerConditions ?? "");
  const [rbProc, setRbProc] = useState(rollbackPlan?.procedures ?? "");

  // PIR state
  const [pirOutcome, setPirOutcome] = useState<ChangePirOutcome>(
    pirRecord?.outcome ?? "successful"
  );
  const [pirLessons, setPirLessons] = useState(pirRecord?.lessonsLearned ?? "");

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

  const validTransitions = CHANGE_TRANSITIONS[change.status];
  const completedTasks = tasks.filter((t) => t.status === "completed").length;
  const taskPct =
    tasks.length > 0 ? Math.round((completedTasks / tasks.length) * 100) : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 rounded-2xl border border-[#E3EAF2] bg-white p-5 shadow-sm lg:flex-row lg:items-center lg:justify-between">
        <div>
          <Link
            href="/changes"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1976D2] hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Voltar para Mudanças
          </Link>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <span className="text-sm font-bold text-[#1976D2]">
              {change.changeNumber}
            </span>
            <Badge variant={CHANGE_TYPE_META[change.changeType].variant}>
              {CHANGE_TYPE_META[change.changeType].label}
            </Badge>
            <Badge variant={CHANGE_RISK_META[change.riskLevel].variant}>
              Risco: {CHANGE_RISK_META[change.riskLevel].label}
            </Badge>
            <Badge variant={CHANGE_STATUS_META[change.status].variant}>
              {CHANGE_STATUS_META[change.status].label}
            </Badge>
          </div>
          <h1 className="mt-1.5 text-xl font-bold text-[#263445]">
            {change.title}
          </h1>
          <p className="mt-1 text-xs text-[#607286]">
            Solicitante: {change.requesterName} · Ambiente: {change.environment} ·
            Serviço: {change.affectedService ?? "—"}
          </p>
        </div>

        {canWrite && validTransitions.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {validTransitions.map((next) => (
              <Button
                key={next}
                size="sm"
                variant={next === "completed" ? "primary" : "secondary"}
                disabled={isPending}
                onClick={() =>
                  runAction(
                    () =>
                      transitionChangeStatusAction({
                        changeId: change.id,
                        targetStatus: next,
                      }),
                    `Status alterado para ${CHANGE_STATUS_META[next].label}.`
                  )
                }
              >
                {CHANGE_STATUS_META[next].label}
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
              Descrição e Justificativa
            </h2>
            <p className="text-sm text-[#435366]">{change.description}</p>
            <p className="text-xs text-[#607286]">
              <strong>Motivo:</strong> {change.reason}
            </p>
          </Card>

          <Card className="border-[#E3EAF2] bg-white p-5 space-y-3">
            <h2 className="flex items-center gap-2 text-sm font-bold text-[#263445]">
              <ShieldAlert className="h-4 w-4 text-[#2196F3]" />
              Avaliação de Impacto e Risco
            </h2>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 text-xs">
              <div>
                <label className="font-semibold text-[#607286]">Operacional</label>
                <select
                  disabled={!canWrite}
                  value={opImpact}
                  onChange={(e) => setOpImpact(e.target.value as IncidentImpact)}
                  className="mt-1 w-full rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-2.5 py-1.5"
                >
                  <option value="low">Baixo</option>
                  <option value="medium">Médio</option>
                  <option value="high">Alto</option>
                </select>
              </div>
              <div>
                <label className="font-semibold text-[#607286]">Segurança</label>
                <select
                  disabled={!canWrite}
                  value={secImpact}
                  onChange={(e) => setSecImpact(e.target.value as IncidentImpact)}
                  className="mt-1 w-full rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-2.5 py-1.5"
                >
                  <option value="low">Baixo</option>
                  <option value="medium">Médio</option>
                  <option value="high">Alto</option>
                </select>
              </div>
              <div>
                <label className="font-semibold text-[#607286]">Disponibilidade</label>
                <select
                  disabled={!canWrite}
                  value={availImpact}
                  onChange={(e) =>
                    setAvailImpact(e.target.value as IncidentImpact)
                  }
                  className="mt-1 w-full rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-2.5 py-1.5"
                >
                  <option value="low">Baixo</option>
                  <option value="medium">Médio</option>
                  <option value="high">Alto</option>
                </select>
              </div>
              <div>
                <label className="font-semibold text-[#607286]">Complexidade</label>
                <select
                  disabled={!canWrite}
                  value={complexity}
                  onChange={(e) =>
                    setComplexity(e.target.value as IncidentImpact)
                  }
                  className="mt-1 w-full rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-2.5 py-1.5"
                >
                  <option value="low">Baixa</option>
                  <option value="medium">Média</option>
                  <option value="high">Alta</option>
                </select>
              </div>
            </div>
            <label className="flex items-center gap-2 text-xs text-[#263445] cursor-pointer">
              <input
                type="checkbox"
                disabled={!canWrite}
                checked={downtime}
                onChange={(e) => setDowntime(e.target.checked)}
                className="accent-[#2196F3]"
              />
              <span>Prevê indisponibilidade (downtime) durante a janela</span>
            </label>
            {canWrite && (
              <div className="flex justify-end">
                <Button
                  size="sm"
                  disabled={isPending}
                  onClick={() =>
                    runAction(
                      () =>
                        saveChangeRiskAction({
                          changeId: change.id,
                          operationalImpact: opImpact,
                          financialImpact: "low",
                          securityImpact: secImpact,
                          availabilityImpact: availImpact,
                          performanceImpact: "low",
                          affectedCisCount: linkedCis.length,
                          dependentServicesCount: change.affectedService ? 1 : 0,
                          affectedUsersEstimate: 50,
                          technicalComplexity: complexity,
                          downtimeExpected: downtime,
                        }),
                      "Avaliação de risco recalculada."
                    )
                  }
                >
                  <Save className="h-3.5 w-3.5" />
                  Calcular & Salvar Risco
                </Button>
              </div>
            )}
          </Card>

          <Card className="border-[#E3EAF2] bg-white p-5 space-y-3">
            <h2 className="flex items-center gap-2 text-sm font-bold text-[#263445]">
              <ListChecks className="h-4 w-4 text-[#2196F3]" />
              Plano de Implementação ({completedTasks}/{tasks.length} · {taskPct}%)
            </h2>
            <div className="h-2 w-full overflow-hidden rounded-full bg-[#EEF3F8]">
              <div
                className="h-full rounded-full bg-[#2196F3]"
                style={{ width: `${taskPct}%` }}
              />
            </div>
            <div className="space-y-2">
              {tasks.map((t) => (
                <div
                  key={t.id}
                  className="flex items-center justify-between rounded-xl bg-[#F5F9FF] p-3 text-xs"
                >
                  <div>
                    <span className="font-bold text-[#1976D2]">#{t.stepOrder}</span>{" "}
                    <span className="font-semibold text-[#263445]">{t.title}</span>
                    <div className="text-[#7A8CA0]">
                      {t.executorGroup ?? "—"} · {t.estimatedMinutes} min
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={CHANGE_TASK_STATUS_META[t.status].variant}>
                      {CHANGE_TASK_STATUS_META[t.status].label}
                    </Badge>
                    {canWrite && t.status !== "completed" && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() =>
                          runAction(
                            () =>
                              updateChangeTaskStatusAction(
                                t.id,
                                change.id,
                                "completed"
                              ),
                            "Etapa concluída."
                          )
                        }
                      >
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
            {canWrite && (
              <div className="flex gap-2">
                <input
                  type="text"
                  value={taskTitle}
                  onChange={(e) => setTaskTitle(e.target.value)}
                  placeholder="Nova etapa de implementação *"
                  className="w-full rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-3 py-1.5 text-xs"
                />
                <select
                  value={taskGroup}
                  onChange={(e) => setTaskGroup(e.target.value)}
                  className="rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-2.5 py-1.5 text-xs"
                >
                  <option value="">Grupo</option>
                  {SUPPORT_GROUPS.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
                <Button
                  size="sm"
                  disabled={isPending || !taskTitle.trim()}
                  onClick={() => {
                    runAction(
                      () =>
                        addChangeTaskAction({
                          changeId: change.id,
                          title: taskTitle,
                          executorGroup: taskGroup,
                          estimatedMinutes: 30,
                        }),
                      "Etapa adicionada."
                    );
                    setTaskTitle("");
                  }}
                >
                  <Plus className="h-3.5 w-3.5" />
                </Button>
              </div>
            )}
          </Card>

          <Card className="border-[#E3EAF2] bg-white p-5 space-y-3">
            <h2 className="flex items-center gap-2 text-sm font-bold text-[#263445]">
              <RotateCcw className="h-4 w-4 text-[#2196F3]" />
              Plano de Rollback (Reversão)
            </h2>
            <div className="space-y-2 text-xs">
              <textarea
                rows={2}
                disabled={!canWrite}
                value={rbDesc}
                onChange={(e) => setRbDesc(e.target.value)}
                placeholder="Descrição do rollback *"
                className="w-full rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] p-2.5"
              />
              <textarea
                rows={2}
                disabled={!canWrite}
                value={rbCond}
                onChange={(e) => setRbCond(e.target.value)}
                placeholder="Condições para acionamento *"
                className="w-full rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] p-2.5"
              />
              <textarea
                rows={2}
                disabled={!canWrite}
                value={rbProc}
                onChange={(e) => setRbProc(e.target.value)}
                placeholder="Procedimentos passo a passo *"
                className="w-full rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] p-2.5"
              />
            </div>
            {canWrite && (
              <div className="flex justify-end">
                <Button
                  size="sm"
                  disabled={
                    isPending || !rbDesc.trim() || !rbCond.trim() || !rbProc.trim()
                  }
                  onClick={() =>
                    runAction(
                      () =>
                        saveRollbackPlanAction({
                          changeId: change.id,
                          description: rbDesc,
                          triggerConditions: rbCond,
                          procedures: rbProc,
                        }),
                      "Plano de rollback salvo."
                    )
                  }
                >
                  <Save className="h-3.5 w-3.5" />
                  Salvar Rollback
                </Button>
              </div>
            )}
          </Card>

          <Card className="border-[#E3EAF2] bg-white p-5 space-y-3">
            <h2 className="flex items-center gap-2 text-sm font-bold text-[#263445]">
              <ClipboardCheck className="h-4 w-4 text-[#2196F3]" />
              Revisão Pós-Implementação (PIR)
            </h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs">
              <select
                disabled={!canWrite}
                value={pirOutcome}
                onChange={(e) => setPirOutcome(e.target.value as ChangePirOutcome)}
                className="rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-3 py-2"
              >
                {Object.entries(PIR_OUTCOME_LABELS).map(([k, l]) => (
                  <option key={k} value={k}>
                    {l}
                  </option>
                ))}
              </select>
              <input
                type="text"
                disabled={!canWrite}
                value={pirLessons}
                onChange={(e) => setPirLessons(e.target.value)}
                placeholder="Lições aprendidas / recomendações"
                className="rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-3 py-2"
              />
            </div>
            {canWrite && (
              <div className="flex justify-end">
                <Button
                  size="sm"
                  disabled={isPending}
                  onClick={() =>
                    runAction(
                      () =>
                        savePirAction({
                          changeId: change.id,
                          outcome: pirOutcome,
                          objectivesAchieved: pirOutcome === "successful",
                          rollbackNeeded: pirOutcome === "rolled_back",
                          lessonsLearned: pirLessons,
                        }),
                      "Revisão PIR registrada."
                    )
                  }
                >
                  <Save className="h-3.5 w-3.5" />
                  Registrar PIR
                </Button>
              </div>
            )}
          </Card>
        </div>

        <div className="space-y-6">
          <Card className="border-[#E3EAF2] bg-white p-5 space-y-3">
            <h3 className="flex items-center gap-2 text-sm font-bold text-[#263445]">
              <UserCheck className="h-4 w-4 text-[#2196F3]" />
              Aprovações ({approvals.length})
            </h3>
            {approvals.length === 0 ? (
              <p className="text-xs text-[#7A8CA0]">
                Mudança Padrão pré-aprovada pelo modelo.
              </p>
            ) : (
              approvals.map((a) => (
                <div
                  key={a.id}
                  className="rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] p-3 text-xs space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[#263445]">
                      {APPROVER_ROLE_LABELS[a.approverRole]}
                    </span>
                    <Badge variant={APPROVAL_DECISION_META[a.decision].variant}>
                      {APPROVAL_DECISION_META[a.decision].label}
                    </Badge>
                  </div>
                  {canApprove && a.decision === "pending" && (
                    <div className="flex gap-1.5">
                      <Button
                        size="sm"
                        disabled={isPending}
                        onClick={() =>
                          runAction(
                            () =>
                              decideChangeApprovalAction({
                                approvalId: a.id,
                                changeId: change.id,
                                decision: "approved",
                              }),
                            "Aprovação registrada."
                          )
                        }
                      >
                        Aprovar
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        disabled={isPending}
                        onClick={() =>
                          runAction(
                            () =>
                              decideChangeApprovalAction({
                                approvalId: a.id,
                                changeId: change.id,
                                decision: "rejected",
                              }),
                            "Rejeição registrada."
                          )
                        }
                      >
                        Rejeitar
                      </Button>
                    </div>
                  )}
                </div>
              ))
            )}
          </Card>

          <Card className="border-[#E3EAF2] bg-white p-5 space-y-2 text-xs">
            <h3 className="text-sm font-bold text-[#263445]">
              Vínculos CMDB · Incidentes · Problemas
            </h3>
            <div>
              <strong>CIs ({linkedCis.length}):</strong>{" "}
              {linkedCis.map((c) => c.code).join(", ") || "Nenhum"}
            </div>
            <div>
              <strong>Incidentes ({linkedIncidents.length}):</strong>{" "}
              {linkedIncidents.map((i) => i.incident_number).join(", ") || "Nenhum"}
            </div>
            <div>
              <strong>Problemas ({linkedProblems.length}):</strong>{" "}
              {linkedProblems.map((p) => p.problem_number).join(", ") || "Nenhum"}
            </div>
          </Card>

          <Card className="border-[#E3EAF2] bg-white p-5 space-y-2">
            <h3 className="text-sm font-bold text-[#263445]">Histórico</h3>
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {activities.map((act) => (
                <div
                  key={act.id}
                  className="rounded-lg bg-[#F5F9FF] p-2.5 text-xs"
                >
                  <div className="font-semibold text-[#263445]">
                    {act.authorName} ·{" "}
                    <span className="text-[#7A8CA0]">
                      {new Date(act.createdAt).toLocaleString("pt-BR")}
                    </span>
                  </div>
                  <div className="mt-0.5 text-[#435366]">{act.body}</div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
