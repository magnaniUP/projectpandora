"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Play, Plus, X } from "lucide-react";
import {
  CiEnvironment,
  DiscoveryConnectorType,
  DiscoveryMethod,
  DiscoveryScheduleFrequency,
} from "@/types/database";
import {
  CONNECTOR_TYPE_META,
  DISCOVERY_METHOD_META,
  SCHEDULE_FREQUENCY_LABELS,
} from "@/modules/discovery/constants";
import {
  createDiscoveryConfigAction,
  runDiscoveryJobAction,
} from "@/modules/discovery/actions";
import { DiscoveryConfigurationRow } from "@/modules/discovery/queries";
import { Button } from "@/components/ui/button";
import { FeedbackBanner } from "@/components/shared/feedback-banner";

export function DiscoveryConfigModal({
  open,
  onClose,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  onSaved: (msg: string) => void;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [method, setMethod] = useState<DiscoveryMethod>("local_runtime_inspection");
  const [connectorType, setConnectorType] =
    useState<DiscoveryConnectorType>("local_host_runtime");
  const [scopeTargets, setScopeTargets] = useState("");
  const [environment, setEnvironment] = useState<CiEnvironment>("production");
  const [requireApproval, setRequireApproval] = useState(true);
  const [autoUpdate, setAutoUpdate] = useState(false);
  const [scheduleFrequency, setScheduleFrequency] =
    useState<DiscoveryScheduleFrequency>("manual_only");
  const [scheduleInterval, setScheduleInterval] = useState("");
  const [scheduleEnabled, setScheduleEnabled] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const selectedMeta = DISCOVERY_METHOD_META[method];

  function handleMethodChange(nextMethod: DiscoveryMethod) {
    setMethod(nextMethod);
    setConnectorType(DISCOVERY_METHOD_META[nextMethod].defaultConnector);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const res = await createDiscoveryConfigAction({
        name,
        description,
        method,
        connectorType,
        scopeTargets,
        environment,
        requireApprovalForNewCis: requireApproval,
        autoUpdateExistingCis: autoUpdate,
        scheduleFrequency,
        scheduleCronOrInterval: scheduleInterval,
        scheduleEnabled,
      });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setName("");
      setDescription("");
      setScopeTargets("");
      onSaved("Configuração de Discovery criada com sucesso.");
      router.refresh();
    });
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#263445]/45 p-4 backdrop-blur-[1px]">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#E3EAF2] bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between border-b border-[#E3EAF2] pb-3">
          <h3 className="text-base font-bold text-[#263445]">
            Nova Configuração de Discovery
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-[#7A8CA0] hover:bg-[#F5F9FF] hover:text-[#263445]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {error && <FeedbackBanner variant="error" message={error} />}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-[#263445]">
                Nome da Configuração *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ex.: Inventário Host Aplicação"
                className="mt-1 w-full rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-3 py-2 text-sm text-[#263445] outline-none focus:border-[#2196F3] focus:bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#263445]">
                Ambiente Alvo
              </label>
              <select
                value={environment}
                onChange={(e) => setEnvironment(e.target.value as CiEnvironment)}
                className="mt-1 w-full rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-3 py-2 text-sm text-[#263445] outline-none focus:border-[#2196F3] focus:bg-white"
              >
                <option value="production">Produção</option>
                <option value="staging">Homologação</option>
                <option value="development">Desenvolvimento</option>
                <option value="test">Teste</option>
                <option value="other">Outro</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-[#263445]">
                Método de Descoberta
              </label>
              <select
                value={method}
                onChange={(e) => handleMethodChange(e.target.value as DiscoveryMethod)}
                className="mt-1 w-full rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-3 py-2 text-sm text-[#263445] outline-none focus:border-[#2196F3] focus:bg-white"
              >
                {Object.entries(DISCOVERY_METHOD_META).map(([key, meta]) => (
                  <option key={key} value={key}>
                    {meta.label} {meta.supportedInCurrentEnv ? "(Operacional)" : "(Requer conector)"}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#263445]">
                Conector Associado
              </label>
              <select
                value={connectorType}
                onChange={(e) =>
                  setConnectorType(e.target.value as DiscoveryConnectorType)
                }
                className="mt-1 w-full rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-3 py-2 text-sm text-[#263445] outline-none focus:border-[#2196F3] focus:bg-white"
              >
                {Object.entries(CONNECTOR_TYPE_META).map(([key, meta]) => (
                  <option key={key} value={key}>
                    {meta.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {!selectedMeta.supportedInCurrentEnv && (
            <FeedbackBanner
              variant="info"
              message={`Execução via Agente Coletor: ${selectedMeta.limitationReason} Se houver um Endpoint Agent ativo na organização, a varredura será despachada automaticamente para a rede local.`}
            />
          )}

          <div>
            <label className="block text-xs font-semibold text-[#263445]">
              Escopo (IPs, Sub-redes ou Origem, separados por vírgula)
            </label>
            <input
              type="text"
              value={scopeTargets}
              onChange={(e) => setScopeTargets(e.target.value)}
              placeholder="Ex.: 10.0.10.0/24, srv-app-01"
              className="mt-1 w-full rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-3 py-2 text-sm text-[#263445] outline-none focus:border-[#2196F3] focus:bg-white"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-[#263445]">
                Frequência de Agendamento
              </label>
              <select
                value={scheduleFrequency}
                onChange={(e) =>
                  setScheduleFrequency(e.target.value as DiscoveryScheduleFrequency)
                }
                className="mt-1 w-full rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-3 py-2 text-sm text-[#263445] outline-none focus:border-[#2196F3] focus:bg-white"
              >
                {Object.entries(SCHEDULE_FREQUENCY_LABELS).map(([k, lbl]) => (
                  <option key={k} value={k}>
                    {lbl}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#263445]">
                Intervalo / Horário (opcional)
              </label>
              <input
                type="text"
                value={scheduleInterval}
                onChange={(e) => setScheduleInterval(e.target.value)}
                placeholder="Ex.: 02:00 UTC ou 0 2 * * *"
                className="mt-1 w-full rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-3 py-2 text-sm text-[#263445] outline-none focus:border-[#2196F3] focus:bg-white"
              />
            </div>
          </div>

          {scheduleFrequency !== "manual_only" && (
            <p className="rounded-xl bg-[#F5F9FF] px-3 py-2 text-xs text-[#607286]">
              Nota: As regras de agendamento são salvas como metadados; o disparo automático recorrente depende de um worker/cron externo conectado à organização.
            </p>
          )}

          <div className="space-y-2 rounded-xl border border-[#E3EAF2] bg-[#F5F9FF] p-3 text-xs text-[#263445]">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={requireApproval}
                onChange={(e) => setRequireApproval(e.target.checked)}
                className="h-4 w-4 accent-[#2196F3]"
              />
              <span>Exigir aprovação manual antes de criar novos CIs na CMDB</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={autoUpdate}
                onChange={(e) => setAutoUpdate(e.target.checked)}
                className="h-4 w-4 accent-[#2196F3]"
              />
              <span>
                Atualizar automaticamente apenas especificações técnicas em CIs existentes (preservando campos manuais protegidos)
              </span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={scheduleEnabled}
                onChange={(e) => setScheduleEnabled(e.target.checked)}
                className="h-4 w-4 accent-[#2196F3]"
              />
              <span>Agendamento habilitado (para disparo por worker externo)</span>
            </label>
          </div>

          <div className="flex justify-end gap-2 border-t border-[#E3EAF2] pt-3">
            <Button type="button" variant="ghost" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Salvando...
                </>
              ) : (
                <>
                  <Plus className="h-4 w-4" />
                  Salvar Configuração
                </>
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function RunDiscoveryModal({
  open,
  configurations,
  onClose,
  onExecuted,
}: {
  open: boolean;
  configurations: DiscoveryConfigurationRow[];
  onClose: () => void;
  onExecuted: (msg: string) => void;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [configurationId, setConfigurationId] = useState<string>("");
  const [title, setTitle] = useState("");
  const [method, setMethod] = useState<DiscoveryMethod>("local_runtime_inspection");
  const [connectorType, setConnectorType] = useState<DiscoveryConnectorType | "">("");
  const [scopeSummary, setScopeSummary] = useState("");
  const [environment, setEnvironment] = useState<CiEnvironment>("production");
  const [importText, setImportText] = useState("");
  const [requireApproval, setRequireApproval] = useState(true);
  const [autoUpdateExisting, setAutoUpdateExisting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const selectedConfig = configurations.find((c) => c.id === configurationId);
  const effectiveMethod = selectedConfig ? selectedConfig.method : method;
  const meta = DISCOVERY_METHOD_META[effectiveMethod];

  function loadJsonTemplate() {
    setImportText(
      JSON.stringify(
        [
          {
            hostname: "srv-app-01",
            ip_address: "10.10.20.15",
            mac_address: "00:1A:2B:3C:4D:5E",
            manufacturer: "Dell",
            model: "PowerEdge R750",
            serial_number: "SN-DELL-99881",
            device_type: "server",
            environment: "production",
            os_name: "Ubuntu Linux",
            os_version: "22.04 LTS",
            cpu: "Intel Xeon Silver",
            cpu_cores: 16,
            ram_gb: 64,
            software: [{ name: "PostgreSQL", version: "16.2" }],
          },
        ],
        null,
        2
      )
    );
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const res = await runDiscoveryJobAction({
        configurationId: configurationId || null,
        title,
        method: effectiveMethod,
        connectorType: connectorType || undefined,
        scopeSummary: scopeSummary.trim() || undefined,
        environment,
        importText,
        requireApproval,
        autoUpdateExisting,
      });
      if (!res.ok) {
        setError(res.error);
        router.refresh();
        return;
      }
      setImportText("");
      setScopeSummary("");
      setTitle("");
      onExecuted(
        res.queuedForCollector
          ? `Varredura "${res.jobCode}" enfileirada para o Agente Coletor.`
          : `Execução concluída com sucesso (${res.totalFound} dispositivo(s) processado(s)).`
      );
      router.refresh();
    });
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#263445]/45 p-4 backdrop-blur-[1px]">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#E3EAF2] bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between border-b border-[#E3EAF2] pb-3">
          <h3 className="text-base font-bold text-[#263445]">
            Executar Tarefa de Discovery
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-[#7A8CA0] hover:bg-[#F5F9FF] hover:text-[#263445]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {error && <FeedbackBanner variant="error" message={error} />}

          <div>
            <label className="block text-xs font-semibold text-[#263445]">
              Usar Configuração Salva (opcional)
            </label>
            <select
              value={configurationId}
              onChange={(e) => setConfigurationId(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-3 py-2 text-sm text-[#263445] outline-none focus:border-[#2196F3] focus:bg-white"
            >
              <option value="">Execução avulsa (selecionar método abaixo)</option>
              {configurations.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} — {DISCOVERY_METHOD_META[c.method].label}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-[#263445]">
                Título da Execução
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ex.: Coleta manual servidor local"
                className="mt-1 w-full rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-3 py-2 text-sm text-[#263445] outline-none focus:border-[#2196F3] focus:bg-white"
              />
            </div>

            {!selectedConfig && (
              <div>
                <label className="block text-xs font-semibold text-[#263445]">
                  Método de Descoberta
                </label>
                <select
                  value={method}
                  onChange={(e) => setMethod(e.target.value as DiscoveryMethod)}
                  className="mt-1 w-full rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-3 py-2 text-sm text-[#263445] outline-none focus:border-[#2196F3] focus:bg-white"
                >
                  {Object.entries(DISCOVERY_METHOD_META).map(([key, m]) => (
                    <option key={key} value={key}>
                      {m.label} {m.supportedInCurrentEnv ? "(Local/Import)" : "(Agente Coletor)"}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {!meta.supportedInCurrentEnv && (
            <div className="space-y-3 rounded-xl border border-[#DCE6F2] bg-[#F5F9FF] p-3">
              <p className="text-xs text-[#263445]">
                Esta varredura será despachada para um <strong>Agente de Inventário</strong> ativo utilizando as credenciais configuradas no cofre.
              </p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-[#263445]">
                    Conector / Protocolo
                  </label>
                  <select
                    value={connectorType || meta.defaultConnector}
                    onChange={(e) => setConnectorType(e.target.value as DiscoveryConnectorType)}
                    className="mt-1 w-full rounded-xl border border-[#DCE5F0] bg-white px-3 py-2 text-sm text-[#263445] outline-none focus:border-[#2196F3]"
                  >
                    {Object.entries(CONNECTOR_TYPE_META)
                      .filter(([k]) => !["none", "local_host_runtime", "csv_json_import"].includes(k))
                      .map(([k, c]) => (
                        <option key={k} value={k}>
                          {c.label}
                        </option>
                      ))}
                  </select>
                </div>
                {!selectedConfig && (
                  <div>
                    <label className="block text-xs font-semibold text-[#263445]">
                      Escopo (IP, CIDR, intervalo ou URL)
                    </label>
                    <input
                      type="text"
                      value={scopeSummary}
                      onChange={(e) => setScopeSummary(e.target.value)}
                      placeholder="Ex.: 192.168.1.0/24 (opcional para APIs)"
                      className="mt-1 w-full rounded-xl border border-[#DCE5F0] bg-white px-3 py-2 text-sm text-[#263445] outline-none focus:border-[#2196F3]"
                    />
                  </div>
                )}
              </div>
            </div>
          )}

          {effectiveMethod === "external_import" && (
            <div>
              <div className="flex items-center justify-between">
                <label className="block text-xs font-semibold text-[#263445]">
                  Payload de Inventário (JSON ou CSV) *
                </label>
                <button
                  type="button"
                  onClick={loadJsonTemplate}
                  className="text-xs font-semibold text-[#2196F3] hover:underline"
                >
                  Inserir exemplo de formato JSON
                </button>
              </div>
              <textarea
                rows={7}
                value={importText}
                onChange={(e) => setImportText(e.target.value)}
                placeholder="Cole aqui o JSON ou CSV exportado do inventário externo..."
                className="mt-1 w-full rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] p-3 font-mono text-xs text-[#263445] outline-none focus:border-[#2196F3] focus:bg-white"
              />
            </div>
          )}

          {!selectedConfig && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-[#263445]">
                  Ambiente
                </label>
                <select
                  value={environment}
                  onChange={(e) => setEnvironment(e.target.value as CiEnvironment)}
                  className="mt-1 w-full rounded-xl border border-[#DCE5F0] bg-[#F5F9FF] px-3 py-2 text-sm text-[#263445] outline-none focus:border-[#2196F3] focus:bg-white"
                >
                  <option value="production">Produção</option>
                  <option value="staging">Homologação</option>
                  <option value="development">Desenvolvimento</option>
                  <option value="test">Teste</option>
                </select>
              </div>

              <div className="flex flex-col justify-end gap-2 text-xs text-[#263445]">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={requireApproval}
                    onChange={(e) => setRequireApproval(e.target.checked)}
                    className="h-4 w-4 accent-[#2196F3]"
                  />
                  <span>Exigir aprovação para novos CIs</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={autoUpdateExisting}
                    onChange={(e) => setAutoUpdateExisting(e.target.checked)}
                    className="h-4 w-4 accent-[#2196F3]"
                  />
                  <span>Atualizar specs técnicas em CIs existentes</span>
                </label>
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2 border-t border-[#E3EAF2] pt-3">
            <Button type="button" variant="ghost" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Processando...
                </>
              ) : (
                <>
                  <Play className="h-4 w-4" />
                  Executar Discovery
                </>
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
