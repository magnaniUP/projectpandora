"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  BookMarked,
  CheckCircle2,
  ListChecks,
  Plus,
  Save,
  SearchCode,
  Send,
  Trash2,
} from "lucide-react";
import {
  IncidentPriority,
  KnownErrorStatus,
  ProblemActionStatus,
  ProblemActivityType,
  ProblemStatus,
  RcaMethod,
  RootCauseStatus,
} from "@/types/database";
import {
  INCIDENT_PRIORITY_META,
  SUPPORT_GROUPS,
} from "@/modules/incidents/constants";
import {
  ISHIKAWA_CATEGORIES,
  KNOWN_ERROR_STATUS_META,
  PROBLEM_ACTION_STATUS_META,
  PROBLEM_STATUS_META,
  PROBLEM_TRANSITIONS,
  PROBLEM_TYPE_LABELS,
  RCA_METHOD_LABELS,
  ROOT_CAUSE_STATUS_META,
} from "@/modules/problems/constants";
import {
  addProblemActivityAction,
  addProblemRcaItemAction,
  assignProblemAction,
  createKnownErrorAction,
  createProblemActionItemAction,
  linkProblemCiAction,
  linkProblemIncidentAction,
  transitionProblemStatusAction,
  unlinkProblemIncidentAction,
  updateKnownErrorStatusAction,
  updateProblemActionStatusAction,
  upsertProblemRcaAction,
} from "@/modules/problems/actions";
import { CiOwnerOption } from "@/modules/cmdb/queries";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { FeedbackBanner } from "@/components/shared/feedback-banner";

export function ProblemDetailClient({
  problem,
  linkedIncidents,
  linkedCis,
  rcaRecord,
  rcaItems,
  knownErrors,
  actions,
  activities,
  availableIncidents,
  availableCis,
  owners,
  canWrite,
  canClose,
  canApproveKedb,
}: {
  problem: {
    id: string;
    problemNumber: string;
    title: string;
    description: string;
    openedAt: string;
    problemType: keyof typeof PROBLEM_TYPE_LABELS;
    categoryName: string;
    affectedService: string | null;
    priority: IncidentPriority;
    status: ProblemStatus;
    assignedUserId: string | null;
    assignedUserName: string | null;
    assignedGroup: string | null;
    resolutionSummary: string | null;
    closureJustification: string | null;
  };
  linkedIncidents: Array<{
    linkId: string;
    incidentId: string;
    incidentNumber: string;
    title: string;
    status: string;
    priority: IncidentPriority;
  }>;
  linkedCis: Array<{
    linkId: string;
    ciId: string;
    code: string;
    name: string;
    operationalStatus: string;
  }>;
  rcaRecord: {
    rootCauseStatus: RootCauseStatus;
    symptoms: string;
    observedProblem: string;
    probableCause: string;
    confirmedRootCause: string;
    evidenceSummary: string;
    hypotheses: string;
    testsPerformed: string;
    testResults: string;
    contributingFactors: string;
    technicalImpact: string;
    operationalImpact: string;
    conclusions: string;
  } | null;
  rcaItems: Array<{
    id: string;
    method: RcaMethod;
    category: string | null;
    promptOrStep: string;
    answerOrFinding: string;
    conclusion: string | null;
  }>;
  knownErrors: Array<{
    id: string;
    keNumber: string;
    title: string;
    description: string;
    knownSymptoms: string;
    workaround: string;
    status: KnownErrorStatus;
  }>;
  actions: Array<{
    id: string;
    title: string;
    assignedUserName: string;
    assignedGroup: string | null;
    dueDate: string | null;
    priority: IncidentPriority;
    status: ProblemActionStatus;
    result: string | null;
  }>;
  activities: Array<{
    id: string;
    activityType: ProblemActivityType;
    isInternal: boolean;
    body: string;
    authorName: string;
    createdAt: string;
  }>;
  availableIncidents: Array<{ id: string; label: string }>;
  availableCis: Array<{ id: string; label: string }>;
  owners: CiOwnerOption[];
  canWrite: boolean;
  canClose: boolean;
  canApproveKedb: boolean;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const [resSummary, setResSummary] = useState(
    problem.resolutionSummary ?? ""
  );
  const [closureJust, setClosureJust] = useState(
    problem.closureJustification ?? ""
  );
  const [assignedUserId, setAssignedUserId] = useState(
    problem.assignedUserId ?? ""
  );
  const [assignedGroup, setAssignedGroup] = useState(
    problem.assignedGroup ?? ""
  );

  // RCA
  const [rcStatus, setRcStatus] = useState<RootCauseStatus>(
    rcaRecord?.rootCauseStatus ?? "unknown"
  );
  const [symptoms, setSymptoms] = useState(rcaRecord?.symptoms ?? "");
  const [probableCause, setProbableCause] = useState(
    rcaRecord?.probableCause ?? ""
  );
  const [confirmedRootCause, setConfirmedRootCause] = useState(
    rcaRecord?.confirmedRootCause ?? ""
  );
  const [hypotheses, setHypotheses] = useState(rcaRecord?.hypotheses ?? "");
  const [evidenceSummary, setEvidenceSummary] = useState(
    rcaRecord?.evidenceSummary ?? ""
  );
  const [conclusions, setConclusions] = useState(rcaRecord?.conclusions ?? "");

  // RCA Item (5 Whys / Ishikawa / Timeline)
  const [rcaMethod, setRcaMethod] = useState<RcaMethod>("5_whys");
  const [rcaCat, setRcaCat] = useState(ISHIKAWA_CATEGORIES[0]);
  const [rcaPrompt, setRcaPrompt] = useState("");
  const [rcaAnswer, setRcaAnswer] = useState("");

  // Known Error
  const [keTitle, setKeTitle] = useState("");
  const [keSymptoms, setKeSymptoms] = useState("");
  const [keWorkaround, setKeWorkaround] = useState("");

  // Action Plan
  const [actTitle, setActTitle] = useState("");
  const [actDue, setActDue] = useState("");
  const [actGroup, setActGroup] = useState("");

  // Links & Activity
  const [linkIncId, setLinkIncId] = useState("");
  const [linkCiId, setLinkCiId] = useState("");
  const [noteBody, setNoteBody] = useState("");

  const validTransitions = PROBLEM_TRANSITIONS[problem.status].filter((t) =>
    t === "closed" ? canClose : true
  );

  const completedActions = actions.filter((a) => a.status === "completed").length;
  const actionProgress =
    actions.length > 0 ? Math.round((completedActions / actions.length) * 100) : 0;

  function runAction(fn: () => Promise<{ ok: boolean; error?: string }>, okMsg: string) {
    setFeedback(null);
    startTransition(async () => {
      const res = await fn();
      if (!res.ok) {
        setFeedback({ type: "error", message: res.error ?? "Erro na operação." });
        return;
      }
      setFeedback({ type: "success", message: okMsg });
      router.refresh();
    });
  }

  const pMeta = INCIDENT_PRIORITY_META[problem.priority];
  const sMeta = PROBLEM_STATUS_META[problem.status];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 rounded-2xl border border-[#E3EAF2] bg-white p-5 shadow-sm lg:flex-row lg:items-center lg:justify-between">
        <div>
          <Link
            href="/problems"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1976D2] hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Voltar para Problemas
          </Link>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <span className="text-sm font-bold text-[#1976D2]">
              {problem.problemNumber}
            </span>
            <Badge variant={pMeta.variant}>{pMeta.label}</Badge>
            <Badge variant={sMeta.variant}>{sMeta.label}</Badge>
          </div>
          <h1 className="mt-1.5 text-xl font-bold text-[#263445]">
            {problem.title}
          </h1>
          <p className="mt-1 text-xs text-[#607286]">
            {PROBLEM_TYPE_LABELS[problem.problemType]} · {problem.categoryName} ·
            Serviço: {problem.affectedService ?? "—"}
          </p>
        </div>

        {canWrite && validTransitions.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {validTransitions.map((next) => (
              <Button
                key={next}
                size="sm"
                variant={next === "resolved" ? "primary" : "secondary"}
                disabled={isPending}
                onClick={() =>
                  runAction(
                    () =>
                      transitionProblemStatusAction({
                        problemId: problem.id,
                        targetStatus: next,
                        resolutionSummary: resSummary,
                        closureJustification: closureJust,
                      }),
                    `Status alterado para ${PROBLEM_STATUS_META[next].label}.`
                  )
                }
              >
                {PROBLEM_STATUS_META[next].label}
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
              Descrição e Resolução Definitiva
            </h2>
            <p className="mt-2 whitespace-pre-wrap text-sm text-[#435366]">
              {problem.description}
            </p>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-[#607286]">
                  Resumo da Resolução Definitiva
                </label>
                <textarea
                  rows={2}
                  disabled={!canWrite}
                  value={resSummary}
                  onChange={(e) => setResSummary(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] p-2.5 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#607286]">
                  Justificativa de Encerramento
                </label>
                <textarea
                  rows={2}
                  disabled={!canWrite}
                  value={closureJust}
                  onChange={(e) => setClosureJust(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] p-2.5 text-xs"
                />
              </div>
            </div>
          </Card>

          <Card className="border-[#E3EAF2] bg-white p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-sm font-bold text-[#263445]">
                <SearchCode className="h-4 w-4 text-[#2196F3]" />
                Análise de Causa-Raiz (RCA)
              </h2>
              <Badge variant={ROOT_CAUSE_STATUS_META[rcStatus].variant}>
                {ROOT_CAUSE_STATUS_META[rcStatus].label}
              </Badge>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-[#607286]">
                  Situação da Causa-Raiz
                </label>
                <select
                  disabled={!canWrite}
                  value={rcStatus}
                  onChange={(e) => setRcStatus(e.target.value as RootCauseStatus)}
                  className="mt-1 w-full rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-3 py-2 text-xs"
                >
                  <option value="unknown">Ainda desconhecida</option>
                  <option value="probable">Causa provável (hipótese)</option>
                  <option value="confirmed">Causa-raiz confirmada</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#607286]">
                  Sintomas Observados
                </label>
                <input
                  type="text"
                  disabled={!canWrite}
                  value={symptoms}
                  onChange={(e) => setSymptoms(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#607286]">
                  Causa Provável (não confirmada)
                </label>
                <textarea
                  rows={2}
                  disabled={!canWrite}
                  value={probableCause}
                  onChange={(e) => setProbableCause(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] p-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#607286]">
                  Causa-Raiz Confirmada
                </label>
                <textarea
                  rows={2}
                  disabled={!canWrite}
                  value={confirmedRootCause}
                  onChange={(e) => setConfirmedRootCause(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] p-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#607286]">
                  Hipóteses Investigadas & Testes
                </label>
                <textarea
                  rows={2}
                  disabled={!canWrite}
                  value={hypotheses}
                  onChange={(e) => setHypotheses(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] p-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#607286]">
                  Evidências e Conclusões
                </label>
                <textarea
                  rows={2}
                  disabled={!canWrite}
                  value={evidenceSummary || conclusions}
                  onChange={(e) => {
                    setEvidenceSummary(e.target.value);
                    setConclusions(e.target.value);
                  }}
                  className="mt-1 w-full rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] p-2 text-xs"
                />
              </div>
            </div>

            {canWrite && (
              <div className="flex justify-end">
                <Button
                  size="sm"
                  disabled={isPending}
                  onClick={() =>
                    runAction(
                      () =>
                        upsertProblemRcaAction({
                          problemId: problem.id,
                          rootCauseStatus: rcStatus,
                          symptoms,
                          probableCause,
                          confirmedRootCause,
                          hypotheses,
                          evidenceSummary,
                          conclusions,
                        }),
                      "Análise RCA salva."
                    )
                  }
                >
                  <Save className="h-3.5 w-3.5" />
                  Salvar RCA
                </Button>
              </div>
            )}

            <div className="border-t border-[#E3EAF2] pt-3 space-y-2">
              <h3 className="text-xs font-bold uppercase text-[#607286]">
                5 Whys / Ishikawa / Linha do Tempo ({rcaItems.length})
              </h3>
              {rcaItems.map((it) => (
                <div
                  key={it.id}
                  className="rounded-xl bg-[#F5F9FF] p-3 text-xs space-y-1"
                >
                  <div className="font-semibold text-[#1976D2]">
                    {RCA_METHOD_LABELS[it.method]}
                    {it.category ? ` · ${it.category}` : ""}
                  </div>
                  <div className="text-[#263445]">
                    <strong>Pergunta/Etapa:</strong> {it.promptOrStep}
                  </div>
                  <div className="text-[#435366]">
                    <strong>Achado/Resposta:</strong> {it.answerOrFinding}
                  </div>
                </div>
              ))}
              {canWrite && (
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-4 pt-1">
                  <select
                    value={rcaMethod}
                    onChange={(e) => setRcaMethod(e.target.value as RcaMethod)}
                    className="rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-2.5 py-1.5 text-xs"
                  >
                    {Object.entries(RCA_METHOD_LABELS).map(([k, l]) => (
                      <option key={k} value={k}>
                        {l}
                      </option>
                    ))}
                  </select>
                  {rcaMethod === "ishikawa" && (
                    <select
                      value={rcaCat}
                      onChange={(e) => setRcaCat(e.target.value)}
                      className="rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-2.5 py-1.5 text-xs"
                    >
                      {ISHIKAWA_CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  )}
                  <input
                    type="text"
                    value={rcaPrompt}
                    onChange={(e) => setRcaPrompt(e.target.value)}
                    placeholder="Por quê / Etapa *"
                    className="rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-2.5 py-1.5 text-xs"
                  />
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      value={rcaAnswer}
                      onChange={(e) => setRcaAnswer(e.target.value)}
                      placeholder="Resposta / Achado *"
                      className="w-full rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-2.5 py-1.5 text-xs"
                    />
                    <Button
                      size="sm"
                      disabled={isPending || !rcaPrompt.trim() || !rcaAnswer.trim()}
                      onClick={() => {
                        runAction(
                          () =>
                            addProblemRcaItemAction({
                              problemId: problem.id,
                              method: rcaMethod,
                              category: rcaMethod === "ishikawa" ? rcaCat : undefined,
                              promptOrStep: rcaPrompt,
                              answerOrFinding: rcaAnswer,
                            }),
                          "Item de análise adicionado."
                        );
                        setRcaPrompt("");
                        setRcaAnswer("");
                      }}
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </Card>

          <Card className="border-[#E3EAF2] bg-white p-5 space-y-3">
            <h2 className="flex items-center gap-2 text-sm font-bold text-[#263445]">
              <BookMarked className="h-4 w-4 text-[#2196F3]" />
              Erros Conhecidos (KEDB) & Workarounds ({knownErrors.length})
            </h2>
            {knownErrors.map((ke) => {
              const kMeta = KNOWN_ERROR_STATUS_META[ke.status];
              return (
                <div
                  key={ke.id}
                  className="rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] p-3 text-xs space-y-1.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[#1976D2]">
                      {ke.keNumber} — {ke.title}
                    </span>
                    <div className="flex items-center gap-2">
                      <Badge variant={kMeta.variant}>{kMeta.label}</Badge>
                      {canApproveKedb && ke.status !== "published" && (
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() =>
                            runAction(
                              () =>
                                updateKnownErrorStatusAction(
                                  ke.id,
                                  problem.id,
                                  "published"
                                ),
                              "Erro conhecido publicado na KEDB."
                            )
                          }
                        >
                          Publicar
                        </Button>
                      )}
                    </div>
                  </div>
                  <div>
                    <strong>Sintomas:</strong> {ke.knownSymptoms}
                  </div>
                  <div className="text-[#1976D2]">
                    <strong>Workaround:</strong> {ke.workaround}
                  </div>
                </div>
              );
            })}
            {canWrite && (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 pt-1">
                <input
                  type="text"
                  value={keTitle}
                  onChange={(e) => setKeTitle(e.target.value)}
                  placeholder="Título do erro conhecido *"
                  className="rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-3 py-1.5 text-xs"
                />
                <input
                  type="text"
                  value={keSymptoms}
                  onChange={(e) => setKeSymptoms(e.target.value)}
                  placeholder="Sintomas conhecidos *"
                  className="rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-3 py-1.5 text-xs"
                />
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={keWorkaround}
                    onChange={(e) => setKeWorkaround(e.target.value)}
                    placeholder="Solução de contorno *"
                    className="w-full rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-3 py-1.5 text-xs"
                  />
                  <Button
                    size="sm"
                    disabled={
                      isPending ||
                      !keTitle.trim() ||
                      !keSymptoms.trim() ||
                      !keWorkaround.trim()
                    }
                    onClick={() => {
                      runAction(
                        () =>
                          createKnownErrorAction({
                            problemId: problem.id,
                            title: keTitle,
                            description: problem.description,
                            knownSymptoms: keSymptoms,
                            workaround: keWorkaround,
                            publishImmediately: canApproveKedb,
                          }),
                        "Erro conhecido registrado."
                      );
                      setKeTitle("");
                      setKeSymptoms("");
                      setKeWorkaround("");
                    }}
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            )}
          </Card>

          <Card className="border-[#E3EAF2] bg-white p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-sm font-bold text-[#263445]">
                <ListChecks className="h-4 w-4 text-[#2196F3]" />
                Plano de Ação ({completedActions}/{actions.length} · {actionProgress}%)
              </h2>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-[#EEF3F8]">
              <div
                className="h-full rounded-full bg-[#2196F3]"
                style={{ width: `${actionProgress}%` }}
              />
            </div>

            <div className="space-y-2">
              {actions.map((a) => {
                const aMeta = PROBLEM_ACTION_STATUS_META[a.status];
                return (
                  <div
                    key={a.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#F5F9FF] p-3 text-xs"
                  >
                    <div>
                      <div className="font-semibold text-[#263445]">{a.title}</div>
                      <div className="text-[#7A8CA0]">
                        {a.assignedGroup ?? "—"} · Prazo: {a.dueDate ?? "—"}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={aMeta.variant}>{aMeta.label}</Badge>
                      {canWrite && a.status !== "completed" && (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() =>
                            runAction(
                              () =>
                                updateProblemActionStatusAction({
                                  actionId: a.id,
                                  problemId: problem.id,
                                  status: "completed",
                                }),
                              "Ação concluída."
                            )
                          }
                        >
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                          Concluir
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {canWrite && (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 pt-1">
                <input
                  type="text"
                  value={actTitle}
                  onChange={(e) => setActTitle(e.target.value)}
                  placeholder="Nova ação corretiva *"
                  className="rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-3 py-1.5 text-xs"
                />
                <select
                  value={actGroup}
                  onChange={(e) => setActGroup(e.target.value)}
                  className="rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-3 py-1.5 text-xs"
                >
                  <option value="">Grupo responsável</option>
                  {SUPPORT_GROUPS.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
                <div className="flex gap-1.5">
                  <input
                    type="date"
                    value={actDue}
                    onChange={(e) => setActDue(e.target.value)}
                    className="w-full rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-2.5 py-1.5 text-xs"
                  />
                  <Button
                    size="sm"
                    disabled={isPending || !actTitle.trim()}
                    onClick={() => {
                      runAction(
                        () =>
                          createProblemActionItemAction({
                            problemId: problem.id,
                            title: actTitle,
                            assignedGroup: actGroup,
                            dueDate: actDue,
                            priority: problem.priority,
                          }),
                        "Ação adicionada ao plano."
                      );
                      setActTitle("");
                    }}
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            )}
          </Card>

          <Card className="border-[#E3EAF2] bg-white p-5 space-y-3">
            <h2 className="text-sm font-bold text-[#263445]">
              Histórico e Notas Técnicas
            </h2>
            <div className="space-y-2">
              {activities.map((act) => (
                <div
                  key={act.id}
                  className="rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] p-3 text-xs"
                >
                  <div className="flex justify-between font-semibold text-[#263445]">
                    <span>{act.authorName}</span>
                    <span className="text-[#7A8CA0]">
                      {new Date(act.createdAt).toLocaleString("pt-BR")}
                    </span>
                  </div>
                  <p className="mt-1 text-[#435366]">{act.body}</p>
                </div>
              ))}
            </div>
            {canWrite && (
              <div className="flex gap-2">
                <input
                  type="text"
                  value={noteBody}
                  onChange={(e) => setNoteBody(e.target.value)}
                  placeholder="Adicionar nota técnica interna..."
                  className="w-full rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-3 py-2 text-xs"
                />
                <Button
                  size="sm"
                  disabled={isPending || !noteBody.trim()}
                  onClick={() => {
                    runAction(
                      () =>
                        addProblemActivityAction({
                          problemId: problem.id,
                          activityType: "technical_note",
                          body: noteBody,
                        }),
                      "Nota técnica registrada."
                    );
                    setNoteBody("");
                  }}
                >
                  <Send className="h-3.5 w-3.5" />
                </Button>
              </div>
            )}
          </Card>
        </div>

        <div className="space-y-6">
          <Card className="border-[#E3EAF2] bg-white p-5 space-y-2.5">
            <h3 className="text-sm font-bold text-[#263445]">Responsabilidade</h3>
            <select
              disabled={!canWrite}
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
              disabled={!canWrite}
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
            {canWrite && (
              <Button
                size="sm"
                className="w-full"
                disabled={isPending}
                onClick={() =>
                  runAction(
                    () =>
                      assignProblemAction({
                        problemId: problem.id,
                        assignedUserId: assignedUserId || null,
                        assignedGroup: assignedGroup || null,
                      }),
                    "Responsável atualizado."
                  )
                }
              >
                Salvar Responsável
              </Button>
            )}
          </Card>

          <Card className="border-[#E3EAF2] bg-white p-5 space-y-3">
            <h3 className="text-sm font-bold text-[#263445]">
              Incidentes Associados ({linkedIncidents.length})
            </h3>
            <div className="space-y-2">
              {linkedIncidents.map((li) => (
                <div
                  key={li.linkId}
                  className="flex items-center justify-between rounded-lg bg-[#F5F9FF] px-3 py-2 text-xs"
                >
                  <Link
                    href={`/incidents/${li.incidentId}`}
                    className="font-semibold text-[#1976D2] hover:underline truncate"
                  >
                    {li.incidentNumber} — {li.title}
                  </Link>
                  {canWrite && (
                    <button
                      type="button"
                      onClick={() =>
                        runAction(
                          () =>
                            unlinkProblemIncidentAction(problem.id, li.linkId),
                          "Incidente desvinculado."
                        )
                      }
                      className="text-rose-600 hover:text-rose-800 ml-2"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
            {canWrite && availableIncidents.length > 0 && (
              <div className="flex gap-1.5">
                <select
                  value={linkIncId}
                  onChange={(e) => setLinkIncId(e.target.value)}
                  className="w-full rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-2.5 py-1.5 text-xs"
                >
                  <option value="">Vincular incidente...</option>
                  {availableIncidents.map((i) => (
                    <option key={i.id} value={i.id}>
                      {i.label}
                    </option>
                  ))}
                </select>
                <Button
                  size="sm"
                  disabled={isPending || !linkIncId}
                  onClick={() => {
                    runAction(
                      () => linkProblemIncidentAction(problem.id, linkIncId),
                      "Incidente associado."
                    );
                    setLinkIncId("");
                  }}
                >
                  <Plus className="h-3.5 w-3.5" />
                </Button>
              </div>
            )}
          </Card>

          <Card className="border-[#E3EAF2] bg-white p-5 space-y-3">
            <h3 className="text-sm font-bold text-[#263445]">
              CIs da CMDB Afetados ({linkedCis.length})
            </h3>
            <div className="space-y-2">
              {linkedCis.map((ci) => (
                <Link
                  key={ci.linkId}
                  href={`/cmdb/${ci.ciId}`}
                  className="block rounded-lg bg-[#F5F9FF] px-3 py-2 text-xs font-semibold text-[#1976D2] hover:underline"
                >
                  {ci.code} — {ci.name} ({ci.operationalStatus})
                </Link>
              ))}
            </div>
            {canWrite && availableCis.length > 0 && (
              <div className="flex gap-1.5">
                <select
                  value={linkCiId}
                  onChange={(e) => setLinkCiId(e.target.value)}
                  className="w-full rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-2.5 py-1.5 text-xs"
                >
                  <option value="">Vincular CI...</option>
                  {availableCis.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
                <Button
                  size="sm"
                  disabled={isPending || !linkCiId}
                  onClick={() => {
                    runAction(
                      () => linkProblemCiAction(problem.id, linkCiId),
                      "CI vinculado."
                    );
                    setLinkCiId("");
                  }}
                >
                  <Plus className="h-3.5 w-3.5" />
                </Button>
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
