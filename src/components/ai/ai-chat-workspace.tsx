"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  AlertTriangle,
  BarChart3,
  Bot,
  CheckCircle2,
  Download,
  Loader2,
  MessageSquarePlus,
  Mic,
  MicOff,
  Pause,
  Play,
  Printer,
  Send,
  ShieldCheck,
  Sparkles,
  Square,
  ThumbsDown,
  ThumbsUp,
  Trash2,
  User,
  Volume2,
  VolumeX,
  XCircle,
} from "lucide-react";
import type { AiConversationDto, AiMessageDto } from "@/modules/ai/chat-queries";
import type { IntelligentReportPayload } from "@/modules/ai/tools/analytics-and-reports";
import { deleteConversationAction } from "@/modules/ai/chat-actions";
import { useAiVoice, type VoiceInteractionMode } from "./use-ai-voice";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

export interface PendingOpUi {
  id: string;
  module: string;
  operationType: string;
  operationLabel: string;
  targetRecordLabel: string | null;
  currentValues: Record<string, unknown> | null;
  proposedPayload: Record<string, unknown>;
  changedFields: string[];
  warnings: string[];
  consequences: string[];
  payloadHash: string;
  status: string;
  expiresAt: string;
  stepIndex?: number;
  totalSteps?: number;
  resultHref?: string | null;
  resultMessage?: string | null;
}

function escapeCsvCell(value: string | number | null | undefined): string {
  const s = value === null || value === undefined ? "" : String(value);
  return `"${s.replace(/"/g, '""')}"`;
}

export function AiChatWorkspace({
  organizationName,
  userName,
  userRole,
  canManageAi,
  canConfirmOperations = false,
  activeProviderInfo,
  initialConversations,
  initialConversationId,
  initialMessages,
  initialPendingOperation = null,
}: {
  organizationName: string;
  userName: string;
  userRole: string;
  canManageAi: boolean;
  canConfirmOperations?: boolean;
  activeProviderInfo: { provider: string; model: string } | null;
  initialConversations: AiConversationDto[];
  initialConversationId: string | null;
  initialMessages: AiMessageDto[];
  initialPendingOperation?: PendingOpUi | null;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [conversations, setConversations] =
    useState<AiConversationDto[]>(initialConversations);
  const [activeConvId, setActiveConvId] = useState<string | null>(
    initialConversationId
  );
  const [messages, setMessages] = useState<AiMessageDto[]>(initialMessages);
  const [inputText, setInputText] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [lastQueryMeta, setLastQueryMeta] = useState<{
    modules: string[];
    references: Array<{ id: string; title: string; href?: string; status?: string }>;
    externalSources: Array<{
      title: string;
      domain: string;
      url: string;
      publishedAt?: string | null;
      queriedAt: string;
      excerpt: string;
      reliability: string;
    }>;
  } | null>(null);
  const [pendingOps, setPendingOps] = useState<PendingOpUi[]>(
    initialPendingOperation ? [initialPendingOperation] : []
  );
  const [reportData, setReportData] = useState<IntelligentReportPayload | null>(
    null
  );
  const [opBusy, setOpBusy] = useState(false);
  const [feedbackByMsgId, setFeedbackByMsgId] = useState<
    Record<string, "positive" | "negative">
  >({});

  async function handleMessageFeedback(
    messageId: string,
    rating: "positive" | "negative"
  ) {
    setFeedbackByMsgId((prev) => ({ ...prev, [messageId]: rating }));
    await fetch("/api/ai/feedback", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messageId, rating }),
    }).catch(() => {});
  }

  function handleNewConversation() {
    setErrorMsg(null);
    setActiveConvId(null);
    setMessages([]);
    router.push("/ai");
  }

  function handleSelectConversation(id: string) {
    setErrorMsg(null);
    router.push(`/ai?c=${encodeURIComponent(id)}`);
  }

  function handleDeleteConversation(id: string) {
    setErrorMsg(null);
    startTransition(async () => {
      const res = await deleteConversationAction(id);
      if (!res.ok) {
        setErrorMsg(res.error);
        return;
      }
      setConversations((prev) => prev.filter((c) => c.id !== id));
      if (activeConvId === id) {
        setActiveConvId(null);
        setMessages([]);
        router.push("/ai");
      } else {
        router.refresh();
      }
    });
  }

  async function sendMessageText(trimmed: string) {
    if (!trimmed || isSending) return;

    setErrorMsg(null);
    setIsSending(true);

    try {
      const resp = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          conversationId: activeConvId,
          message: trimmed,
        }),
      });

      const data = (await resp.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        conversation?: AiConversationDto;
        queriedModules?: string[];
        references?: Array<{ id: string; title: string; href?: string; status?: string }>;
        externalSources?: Array<{
          title: string;
          domain: string;
          url: string;
          publishedAt?: string | null;
          queriedAt: string;
          excerpt: string;
          reliability: string;
        }>;
        pendingOperation?: PendingOpUi | null;
        pendingOperations?: PendingOpUi[];
        reportData?: IntelligentReportPayload | null;
        userMessage?: AiMessageDto;
        assistantMessage?: AiMessageDto;
      };

      if (!resp.ok || !data.ok || !data.userMessage || !data.assistantMessage) {
        setErrorMsg(
          data.error || `Falha na comunicação com o Assistente (HTTP ${resp.status}).`
        );
        return;
      }

      setInputText("");
      setMessages((prev) => [...prev, data.userMessage!, data.assistantMessage!]);
      if (data.pendingOperations && data.pendingOperations.length > 0) {
        setPendingOps(data.pendingOperations);
      } else if (data.pendingOperation) {
        setPendingOps([data.pendingOperation]);
      }
      if (data.reportData) {
        setReportData(data.reportData);
      }
      if (
        data.queriedModules?.length ||
        data.references?.length ||
        data.externalSources?.length
      ) {
        setLastQueryMeta({
          modules: data.queriedModules ?? [],
          references: data.references ?? [],
          externalSources: data.externalSources ?? [],
        });
      } else {
        setLastQueryMeta(null);
      }

      if (data.conversation) {
        const conv = data.conversation;
        setActiveConvId(conv.id);
        setConversations((prev) => {
          const without = prev.filter((c) => c.id !== conv.id);
          return [
            {
              id: conv.id,
              title: conv.title,
              provider: conv.provider,
              model: conv.model,
              lastMessageAt: conv.lastMessageAt,
              createdAt: conv.createdAt ?? conv.lastMessageAt,
            },
            ...without,
          ];
        });
      }

      if (
        voice.voiceMode === "voice_and_text" ||
        voice.voiceMode === "voice_conversation"
      ) {
        voice.speakText(data.assistantMessage.content);
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Erro de rede ao enviar mensagem ao Assistente de IA."
      );
    } finally {
      setIsSending(false);
    }
  }

  const voice = useAiVoice({
    conversationId: activeConvId,
    onTranscriptUpdate: (text) => setInputText(text),
    onAutoSendInConversation: async (text) => {
      await sendMessageText(text);
    },
  });

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = inputText.trim();
    await sendMessageText(trimmed);
  }

  async function executeConfirmSingle(op: PendingOpUi): Promise<boolean> {
    const resp = await fetch(`/api/ai/operations/${op.id}/confirm`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ payloadHash: op.payloadHash }),
    });
    const data = (await resp.json().catch(() => ({}))) as {
      ok?: boolean;
      error?: string;
      message?: string;
      resultHref?: string | null;
    };
    if (!resp.ok || !data.ok) {
      const errMsg = data.error || "Não foi possível confirmar a operação.";
      setErrorMsg(errMsg);
      setPendingOps((prev) =>
        prev.map((item) =>
          item.id === op.id
            ? { ...item, status: "failed", resultMessage: errMsg }
            : item
        )
      );
      return false;
    }
    setPendingOps((prev) =>
      prev.map((item) =>
        item.id === op.id
          ? {
              ...item,
              status: "completed",
              resultHref: data.resultHref ?? null,
              resultMessage: data.message ?? "Operação concluída.",
            }
          : item
      )
    );
    return true;
  }

  async function handleConfirmOp(opId: string) {
    const target = pendingOps.find((o) => o.id === opId);
    if (!target || opBusy) return;
    setErrorMsg(null);
    setOpBusy(true);
    try {
      await executeConfirmSingle(target);
    } finally {
      setOpBusy(false);
    }
  }

  async function handleRunPlanSequence() {
    if (opBusy) return;
    const queue = pendingOps.filter((o) => o.status === "pending_confirmation");
    if (queue.length === 0) return;
    setErrorMsg(null);
    setOpBusy(true);
    try {
      for (const step of queue) {
        const ok = await executeConfirmSingle(step);
        if (!ok) {
          setErrorMsg(
            `Execução sequencial interrompida na etapa "${step.operationLabel}" para evitar alterações inconsistentes.`
          );
          break;
        }
      }
    } finally {
      setOpBusy(false);
    }
  }

  async function handleCancelOp(opId: string) {
    const target = pendingOps.find((o) => o.id === opId);
    if (!target || opBusy) return;
    setErrorMsg(null);
    setOpBusy(true);
    try {
      const resp = await fetch(`/api/ai/operations/${target.id}/cancel`, {
        method: "POST",
      });
      if (resp.ok) {
        setPendingOps((prev) =>
          prev.map((item) =>
            item.id === target.id ? { ...item, status: "cancelled" } : item
          )
        );
      }
    } finally {
      setOpBusy(false);
    }
  }

  function handleExportCsv(report: IntelligentReportPayload) {
    const lines: string[] = [];
    lines.push([escapeCsvCell(report.title), escapeCsvCell(`Período: ${report.period}`)].join(","));
    lines.push("");
    lines.push([escapeCsvCell("KPI"), escapeCsvCell("Valor"), escapeCsvCell("Observação")].join(","));
    for (const kpi of report.kpis) {
      lines.push(
        [escapeCsvCell(kpi.label), escapeCsvCell(kpi.value), escapeCsvCell(kpi.note ?? "")].join(",")
      );
    }
    lines.push("");
    lines.push(report.tableHeaders.map(escapeCsvCell).join(","));
    for (const row of report.tableRows) {
      lines.push(row.map(escapeCsvCell).join(","));
    }
    const bom = "\uFEFF";
    const blob = new Blob([bom + lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `relatorio-ia-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-4">
      {/* Top Info Bar */}
      <Card className="border border-[#DCE6F2] bg-white p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E3F2FD] text-[#1976D2]">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-[#263445]">
                Assistente de IA — Enterprise AI
              </h1>
              <p className="text-xs text-[#607286]">
                Organização: <strong>{organizationName}</strong> • Usuário:{" "}
                <strong>{userName}</strong> ({userRole})
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="info" className="gap-1">
              <ShieldCheck className="h-3 w-3" />
              {canConfirmOperations ? "Leitura + Escrita com Confirmação" : "Modo Somente Leitura"}
            </Badge>
            {activeProviderInfo ? (
              <Badge variant="success">
                {activeProviderInfo.provider.toUpperCase()} • {activeProviderInfo.model}
              </Badge>
            ) : (
              <Badge variant="warning">Provedor não configurado</Badge>
            )}
          </div>
        </div>
      </Card>

      {!activeProviderInfo && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-950 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-amber-700 shrink-0" />
            <span>
              Nenhum provedor de IA ativo com credencial configurada para esta organização. Configure Google Gemini ou OpenAI para iniciar conversas reais.
            </span>
          </div>
          {canManageAi && (
            <Link
              href="/settings"
              className="rounded-lg bg-[#2196F3] px-3 py-1.5 font-semibold text-white hover:bg-[#1976D2]"
            >
              Configurar Provedor
            </Link>
          )}
        </div>
      )}

      {/* Main Responsive Chat Layout */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Conversations Sidebar */}
        <Card className="lg:col-span-4 xl:col-span-3 border border-[#E3EAF2] bg-white p-3 flex flex-col max-h-[680px]">
          <Button
            type="button"
            onClick={handleNewConversation}
            className="w-full justify-center gap-2 mb-3"
          >
            <MessageSquarePlus className="h-4 w-4" />
            Nova Conversa
          </Button>

          <div className="text-[11px] font-semibold uppercase tracking-wider text-[#7A8CA0] px-1 mb-2">
            Conversas Recentes ({conversations.length})
          </div>

          <div className="flex-1 overflow-y-auto space-y-1.5">
            {conversations.length === 0 ? (
              <p className="px-2 py-4 text-center text-xs text-[#7A8CA0]">
                Nenhuma conversa salva ainda.
              </p>
            ) : (
              conversations.map((c) => {
                const selected = c.id === activeConvId;
                return (
                  <div
                    key={c.id}
                    className={`group flex items-center justify-between gap-1.5 rounded-xl px-2.5 py-2 text-xs transition-colors ${
                      selected
                        ? "bg-[#E3F2FD] text-[#1976D2] font-semibold"
                        : "hover:bg-[#F5F9FF] text-[#263445]"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => handleSelectConversation(c.id)}
                      className="flex-1 text-left truncate cursor-pointer"
                      title={c.title}
                    >
                      <div className="truncate">{c.title}</div>
                      <div className="text-[10px] font-normal text-[#7A8CA0]">
                        {new Date(c.lastMessageAt).toLocaleString("pt-BR", {
                          dateStyle: "short",
                          timeStyle: "short",
                        })}
                      </div>
                    </button>
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => handleDeleteConversation(c.id)}
                      className="rounded p-1 text-[#7A8CA0] hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                      aria-label="Excluir conversa"
                      title="Excluir conversa"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </Card>

        {/* Chat Area */}
        <Card className="lg:col-span-8 xl:col-span-9 border border-[#E3EAF2] bg-white flex flex-col h-[680px]">
          {/* Barra de Voice AI */}
          <div className="border-b border-[#E3EAF2] bg-[#F8FBFF] px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold text-[#1976D2] flex items-center gap-1">
                <Volume2 className="h-3.5 w-3.5" />
                Modo:
              </span>
              <select
                aria-label="Modo de interação por voz"
                value={voice.voiceMode}
                onChange={(e) => {
                  const next = e.target.value as VoiceInteractionMode;
                  if (next === "text_only") voice.stopSpeech();
                  voice.setVoiceMode(next);
                }}
                className="rounded-lg border border-[#D4DFEC] bg-white px-2 py-1 text-xs text-[#263445]"
              >
                <option value="text_only">Somente Texto</option>
                <option value="voice_input">Entrada por Voz (revisar antes)</option>
                <option value="voice_and_text">Voz + Resposta Falada</option>
                <option value="voice_conversation">Conversa por Voz Completa</option>
              </select>

              <select
                aria-label="Idioma da voz"
                value={voice.language}
                onChange={(e) => voice.setLanguage(e.target.value)}
                className="rounded-lg border border-[#D4DFEC] bg-white px-2 py-1 text-xs text-[#263445]"
              >
                <option value="pt-BR">Português (BR)</option>
                <option value="en-US">English (US)</option>
                <option value="es-ES">Español</option>
              </select>

              {voice.voices.length > 0 && (
                <select
                  aria-label="Selecionar voz"
                  value={voice.selectedVoiceURI}
                  onChange={(e) => voice.setSelectedVoiceURI(e.target.value)}
                  className="max-w-[170px] rounded-lg border border-[#D4DFEC] bg-white px-2 py-1 text-xs text-[#263445]"
                >
                  <option value="">Voz padrão do sistema</option>
                  {voice.voices.map((v) => (
                    <option key={v.voiceURI} value={v.voiceURI}>
                      {v.name} ({v.lang})
                    </option>
                  ))}
                </select>
              )}

              {voice.capabilities.speechSynthesis && (
                <label className="hidden sm:flex items-center gap-1 text-[11px] text-[#607286]">
                  Vol:
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.1}
                    value={voice.volume}
                    onChange={(e) => voice.setVolume(Number(e.target.value))}
                    className="w-14 accent-[#2196F3]"
                    aria-label="Volume do áudio"
                  />
                </label>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {voice.voiceState === "listening" && (
                <Badge variant="info" className="animate-pulse gap-1">
                  <Mic className="h-3 w-3" /> Ouvindo...
                </Badge>
              )}
              {voice.voiceState === "processing" && (
                <Badge variant="warning" className="gap-1">
                  <Loader2 className="h-3 w-3 animate-spin" /> Transcrevendo...
                </Badge>
              )}
              {voice.voiceState === "speaking" && (
                <>
                  <Badge variant="success" className="animate-pulse gap-1">
                    <Volume2 className="h-3 w-3" /> Falando...
                  </Badge>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={voice.pauseSpeech}
                    className="h-7 px-2 gap-1"
                  >
                    <Pause className="h-3 w-3" /> Pausar
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={voice.stopSpeech}
                    className="h-7 px-2 gap-1 text-rose-700 border-rose-200"
                  >
                    <Square className="h-3 w-3" /> Parar
                  </Button>
                </>
              )}
              {voice.voiceState === "paused" && (
                <>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={voice.resumeSpeech}
                    className="h-7 px-2 gap-1"
                  >
                    <Play className="h-3 w-3" /> Retomar
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={voice.stopSpeech}
                    className="h-7 px-2 gap-1 text-rose-700 border-rose-200"
                  >
                    <Square className="h-3 w-3" /> Parar
                  </Button>
                </>
              )}
              {voice.voiceMode === "voice_conversation" && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={voice.endVoiceConversation}
                  className="h-7 px-2 gap-1 border-rose-200 text-rose-700"
                >
                  <VolumeX className="h-3 w-3" /> Encerrar Voz
                </Button>
              )}
            </div>
          </div>

          {(voice.voiceError || voice.voiceNotice) && (
            <div
              className={`mx-4 mt-2 rounded-lg border px-3 py-1.5 text-[11px] flex items-center justify-between gap-2 ${
                voice.voiceError
                  ? "border-rose-200 bg-rose-50 text-rose-700"
                  : "border-amber-200 bg-amber-50 text-amber-800"
              }`}
            >
              <span>{voice.voiceError || voice.voiceNotice}</span>
              <span className="text-[10px] opacity-80">
                Áudio processado em memória sem armazenamento permanente.
              </span>
            </div>
          )}

          <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
            {messages.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center text-center max-w-lg mx-auto space-y-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#E3F2FD] text-[#1976D2]">
                  <Bot className="h-6 w-6" />
                </div>
                <h2 className="text-base font-bold text-[#263445]">
                  Bem-vindo ao Enterprise AI Assistant
                </h2>
                <p className="text-xs leading-relaxed text-[#607286]">
                  Este assistente opera em <strong>modo somente leitura</strong> para apoiar análises de ITSM, CMDB, ITAM, SAM e boas práticas ITIL dentro da organização <strong>{organizationName}</strong>. Nenhuma alteração ou comando é executado automaticamente.
                </p>
              </div>
            ) : (
              messages.map((m) => {
                const isUser = m.role === "user";
                return (
                  <div
                    key={m.id}
                    className={`flex gap-3 ${isUser ? "justify-end" : "justify-start"}`}
                  >
                    {!isUser && (
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#E3F2FD] text-[#1976D2]">
                        <Bot className="h-4 w-4" />
                      </div>
                    )}
                    <div
                      className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                        isUser
                          ? "bg-[#2196F3] text-white"
                          : "border border-[#E3EAF2] bg-[#F8FBFF] text-[#263445]"
                      }`}
                    >
                      <div className="whitespace-pre-wrap break-words">{m.content}</div>
                      <div
                        className={`mt-1.5 flex flex-wrap items-center gap-2 text-[10px] ${
                          isUser ? "text-white/80" : "text-[#7A8CA0]"
                        }`}
                      >
                        <span>
                          {new Date(m.createdAt).toLocaleTimeString("pt-BR", {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                        {!isUser && m.provider && (
                          <span>
                            • {m.provider} ({m.model})
                          </span>
                        )}
                        {!isUser && m.totalTokens > 0 && (
                          <span>• {m.totalTokens} tokens</span>
                        )}
                        {!isUser && (
                          <span className="inline-flex items-center gap-1 ml-auto">
                            {voice.capabilities.speechSynthesis && (
                              <button
                                type="button"
                                onClick={() => voice.speakText(m.content)}
                                aria-label="Ouvir resposta"
                                title="Reproduzir resposta em áudio"
                                className="rounded p-0.5 transition-colors hover:text-[#1976D2] cursor-pointer"
                              >
                                <Volume2 className="h-3 w-3" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleMessageFeedback(m.id, "positive")}
                              aria-label="Avaliar como útil"
                              title="Resposta útil"
                              className={`rounded p-0.5 transition-colors cursor-pointer ${
                                feedbackByMsgId[m.id] === "positive"
                                  ? "text-emerald-600 bg-emerald-50"
                                  : "hover:text-[#1976D2]"
                              }`}
                            >
                              <ThumbsUp className="h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleMessageFeedback(m.id, "negative")}
                              aria-label="Avaliar como não útil"
                              title="Resposta não útil"
                              className={`rounded p-0.5 transition-colors cursor-pointer ${
                                feedbackByMsgId[m.id] === "negative"
                                  ? "text-rose-600 bg-rose-50"
                                  : "hover:text-rose-600"
                              }`}
                            >
                              <ThumbsDown className="h-3 w-3" />
                            </button>
                          </span>
                        )}
                      </div>
                    </div>
                    {isUser && (
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#EEF4FB] text-[#1976D2]">
                        <User className="h-4 w-4" />
                      </div>
                    )}
                  </div>
                );
              })
            )}

            {isSending && (
              <div className="flex items-center gap-2 text-xs text-[#1976D2]">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Processando resposta com o provedor configurado...</span>
              </div>
            )}
          </div>

          {reportData && (
            <div className="mx-4 mb-2 rounded-xl border border-[#DCE6F2] bg-white p-4 text-xs space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <BarChart3 className="h-4 w-4 text-[#1976D2]" />
                  <div>
                    <div className="font-bold text-sm text-[#263445]">{reportData.title}</div>
                    <div className="text-[11px] text-[#607286]">
                      Período: {reportData.period} • Gerado em{" "}
                      {new Date(reportData.generatedAt).toLocaleString("pt-BR")}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 print:hidden">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => handleExportCsv(reportData)}
                    className="gap-1.5"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Exportar CSV
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => window.print()}
                    className="gap-1.5"
                  >
                    <Printer className="h-3.5 w-3.5" />
                    Imprimir / PDF
                  </Button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
                {reportData.kpis.map((kpi) => (
                  <div
                    key={kpi.label}
                    className="rounded-lg border border-[#DCE6F2] bg-[#F8FBFF] p-2.5"
                  >
                    <div className="text-[10px] font-semibold uppercase text-[#607286]">
                      {kpi.label}
                    </div>
                    <div className="text-base font-bold text-[#1976D2]">{kpi.value}</div>
                    {kpi.note && <div className="text-[10px] text-[#607286]">{kpi.note}</div>}
                  </div>
                ))}
              </div>

              {reportData.monthlyTrend.months.length > 0 && (
                <div className="rounded-lg border border-[#DCE6F2] bg-[#F8FBFF] p-3 space-y-2">
                  <div className="font-semibold text-[#263445]">
                    {reportData.monthlyTrend.metric} (amostra: {reportData.monthlyTrend.sampleSize})
                  </div>
                  <div className="flex items-end gap-2 h-24 pt-2">
                    {(() => {
                      const maxVal = Math.max(
                        1,
                        ...reportData.monthlyTrend.months.map((m) => m.count)
                      );
                      return reportData.monthlyTrend.months.map((m) => (
                        <div key={m.month} className="flex-1 flex flex-col items-center gap-1">
                          <span className="text-[10px] font-semibold text-[#1976D2]">
                            {m.count}
                          </span>
                          <div
                            className="w-full max-w-[36px] rounded-t bg-[#2196F3]"
                            style={{
                              height: `${Math.max(8, Math.round((m.count / maxVal) * 56))}px`,
                            }}
                          />
                          <span className="text-[10px] text-[#607286]">{m.month}</span>
                        </div>
                      ));
                    })()}
                  </div>
                  <div className="text-[11px] text-[#607286]">
                    {reportData.monthlyTrend.methodology}
                  </div>
                  {reportData.monthlyTrend.sampleWarning && (
                    <div className="rounded border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] text-amber-800">
                      {reportData.monthlyTrend.sampleWarning}
                    </div>
                  )}
                </div>
              )}

              {reportData.anomalies.length > 0 && (
                <div className="space-y-1.5">
                  <div className="font-semibold text-[#263445]">
                    Pontos de Atenção & Anomalias ({reportData.anomalies.length})
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {reportData.anomalies.map((a, idx) => (
                      <div
                        key={`${a.module}-${idx}`}
                        className="rounded-lg border border-amber-200 bg-amber-50/70 p-2.5 space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-amber-950">{a.title}</span>
                          <Badge
                            variant={
                              a.impact === "alto"
                                ? "danger"
                                : a.impact === "medio"
                                ? "warning"
                                : "info"
                            }
                          >
                            {a.impact}
                          </Badge>
                        </div>
                        <div className="text-[11px] text-amber-900">
                          Critério: {a.criterion} • Evidências: {a.evidenceCount}
                        </div>
                        <div className="text-[11px] text-[#263445]">
                          <strong>Recomendação:</strong> {a.recommendation}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {reportData.tableRows.length > 0 && (
                <div className="overflow-x-auto rounded-lg border border-[#DCE6F2]">
                  <table className="w-full text-left text-[11px]">
                    <thead className="bg-[#F5F9FF] text-[#4D5E73]">
                      <tr>
                        {reportData.tableHeaders.map((h) => (
                          <th key={h} className="px-2.5 py-1.5 font-semibold">
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E3EAF2]">
                      {reportData.tableRows.map((row, idx) => (
                        <tr key={idx} className="bg-white">
                          {row.map((cell, cIdx) => (
                            <td key={cIdx} className="px-2.5 py-1.5 text-[#263445]">
                              {cell}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {pendingOps.length > 0 && (
            <div className="mx-4 mb-2 space-y-2">
              {pendingOps.filter((o) => o.status === "pending_confirmation").length > 1 &&
                canConfirmOperations && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#2196F3]/40 bg-[#E3F2FD]/60 px-3.5 py-2 text-xs">
                    <span className="font-semibold text-[#1976D2]">
                      Plano de Automação Assistida ({pendingOps.length} etapas) — executa em
                      ordem e para automaticamente se alguma etapa falhar.
                    </span>
                    <Button
                      type="button"
                      size="sm"
                      disabled={opBusy}
                      onClick={handleRunPlanSequence}
                      className="gap-1.5"
                    >
                      <Play className="h-3.5 w-3.5" />
                      Confirmar e Executar Sequência
                    </Button>
                  </div>
                )}

              {pendingOps.map((op) => (
                <div
                  key={op.id}
                  className="rounded-xl border border-[#2196F3]/40 bg-[#F5F9FF] p-3.5 text-xs space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="font-bold text-[#1976D2]">
                        {op.totalSteps && op.totalSteps > 1
                          ? `Etapa ${op.stepIndex ?? 1}/${op.totalSteps} • `
                          : ""}
                        Prévia de Operação ({op.module.toUpperCase()}): {op.operationLabel}
                      </span>
                      <div className="text-[11px] text-[#607286]">
                        Org: <strong>{organizationName}</strong> • Hash:{" "}
                        <code>{op.payloadHash.slice(0, 16)}…</code> • Validade:{" "}
                        {new Date(op.expiresAt).toLocaleString("pt-BR")}
                      </div>
                    </div>
                    <Badge
                      variant={
                        op.status === "completed"
                          ? "success"
                          : op.status === "cancelled" || op.status === "failed"
                          ? "danger"
                          : "warning"
                      }
                    >
                      {op.status}
                    </Badge>
                  </div>

                  {op.targetRecordLabel && (
                    <div className="text-[#263445]">
                      <strong>Registro:</strong> {op.targetRecordLabel}
                    </div>
                  )}

                  {op.currentValues && (
                    <div className="rounded-lg border border-amber-200 bg-amber-50 p-2 font-mono text-[11px] text-amber-950 overflow-x-auto">
                      <div className="font-sans font-semibold mb-1">Valores atuais:</div>
                      {JSON.stringify(op.currentValues, null, 2)}
                    </div>
                  )}

                  <div className="rounded-lg border border-[#DCE6F2] bg-white p-2.5 font-mono text-[11px] text-[#263445] overflow-x-auto">
                    <div className="font-sans font-semibold mb-1">Novos valores propostos:</div>
                    {JSON.stringify(op.proposedPayload, null, 2)}
                  </div>

                  {op.warnings.length > 0 && (
                    <div className="text-amber-800">
                      <strong>Avisos:</strong> {op.warnings.join(" ")}
                    </div>
                  )}

                  {op.status === "pending_confirmation" && canConfirmOperations && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      <Button
                        type="button"
                        size="sm"
                        disabled={opBusy}
                        onClick={() => handleConfirmOp(op.id)}
                        className="gap-1.5"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Confirmar operação
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={opBusy}
                        onClick={() => handleCancelOp(op.id)}
                        className="gap-1.5 border-rose-200 text-rose-700 hover:bg-rose-50"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        Cancelar operação
                      </Button>
                    </div>
                  )}

                  {op.status === "completed" && (
                    <div className="flex items-center justify-between text-emerald-800 font-medium">
                      <span>{op.resultMessage}</span>
                      {op.resultHref && (
                        <Link
                          href={op.resultHref}
                          className="text-[#1976D2] hover:underline font-semibold"
                        >
                          Abrir registro →
                        </Link>
                      )}
                    </div>
                  )}

                  {op.status === "failed" && op.resultMessage && (
                    <div className="text-rose-700 font-medium">{op.resultMessage}</div>
                  )}
                </div>
              ))}
            </div>
          )}

          {errorMsg && (
            <div className="mx-4 mb-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs text-rose-700 flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {lastQueryMeta &&
            (lastQueryMeta.modules.length > 0 ||
              lastQueryMeta.references.length > 0 ||
              lastQueryMeta.externalSources.length > 0) && (
            <div className="mx-4 mb-2 rounded-xl border border-[#DCE6F2] bg-[#F8FBFF] px-3.5 py-2 text-xs space-y-2">
              {lastQueryMeta.modules.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 text-[#4D5E73]">
                  <span className="font-semibold">Módulos consultados:</span>
                  {lastQueryMeta.modules.map((m) => (
                    <Badge key={m} variant="info">
                      {m}
                    </Badge>
                  ))}
                </div>
              )}
              {lastQueryMeta.references.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-semibold text-[#4D5E73]">Referências internas:</span>
                  {lastQueryMeta.references.map((ref) =>
                    ref.href ? (
                      <Link
                        key={ref.id}
                        href={ref.href}
                        className="rounded-md border border-[#DCE6F2] bg-white px-2 py-0.5 text-[11px] font-medium text-[#1976D2] hover:bg-[#E3F2FD]"
                      >
                        {ref.title}
                      </Link>
                    ) : (
                      <span
                        key={ref.id}
                        className="rounded-md border border-[#E3EAF2] bg-white px-2 py-0.5 text-[11px] text-[#607286]"
                      >
                        {ref.title}
                      </span>
                    )
                  )}
                </div>
              )}
              {lastQueryMeta.externalSources.length > 0 && (
                <div className="space-y-1">
                  <div className="font-semibold text-[#4D5E73]">
                    Fontes Externas Verificadas ({lastQueryMeta.externalSources.length}):
                  </div>
                  <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                    {lastQueryMeta.externalSources.map((src, idx) => (
                      <a
                        key={`${src.url}-${idx}`}
                        href={src.url.startsWith("https://") ? src.url : "#"}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="block rounded-lg border border-[#DCE6F2] bg-white p-2 hover:bg-[#E3F2FD]/40 transition-colors"
                      >
                        <div className="font-medium text-[#1976D2] truncate">{src.title}</div>
                        <div className="text-[10px] text-[#607286]">
                          {src.domain} • {src.reliability} • Consulta:{" "}
                          {new Date(src.queriedAt).toLocaleString("pt-BR")}
                        </div>
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          <form
            onSubmit={handleSend}
            className="border-t border-[#E3EAF2] p-3 sm:p-4 flex gap-2 items-end bg-[#F8FBFF]"
          >
            <textarea
              rows={2}
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  void handleSend(e);
                }
              }}
              placeholder="Digite sua pergunta sobre CMDB, ITSM, processos ou arquitetura (modo somente leitura)..."
              disabled={isSending}
              className="flex-1 resize-none rounded-xl border border-[#D4DFEC] bg-white px-3.5 py-2 text-sm text-[#263445] focus:border-[#2196F3] focus:outline-none"
            />
            <Button
              type="button"
              variant={voice.voiceState === "listening" ? "outline" : "outline"}
              disabled={isSending || voice.voiceState === "processing"}
              onClick={() => {
                if (voice.voiceState === "listening") {
                  voice.stopListening();
                } else {
                  void voice.startListening();
                }
              }}
              aria-label={
                voice.voiceState === "listening"
                  ? "Encerrar captura de voz"
                  : "Falar pelo microfone"
              }
              title={
                voice.voiceState === "listening"
                  ? "Encerrar captura de voz"
                  : "Falar pelo microfone (áudio efêmero sem gravação)"
              }
              className={`h-11 px-3 gap-1.5 ${
                voice.voiceState === "listening"
                  ? "border-rose-300 bg-rose-50 text-rose-700 animate-pulse"
                  : "border-[#D4DFEC] text-[#1976D2] hover:bg-[#E3F2FD]"
              }`}
            >
              {voice.voiceState === "listening" ? (
                <MicOff className="h-4 w-4" />
              ) : (
                <Mic className="h-4 w-4" />
              )}
              <span className="hidden md:inline">
                {voice.voiceState === "listening" ? "Parar" : "Voz"}
              </span>
            </Button>
            <Button
              type="submit"
              disabled={isSending || !inputText.trim()}
              className="h-11 px-4 gap-1.5"
            >
              {isSending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
              <span className="hidden sm:inline">Enviar</span>
            </Button>
          </form>
        </Card>
      </div>
    </div>
  );
}
