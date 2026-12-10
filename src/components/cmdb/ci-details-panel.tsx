"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  Database,
  Link2,
  Plus,
  Trash2,
} from "lucide-react";
import {
  CiTypeOption,
  ConfigurationItemDetails,
} from "@/modules/cmdb/queries";
import { deleteCiRelationshipAction } from "@/modules/cmdb/actions";
import {
  CI_CRITICALITY_META,
  CI_DATA_CLASSIFICATION_LABELS,
  CI_ENVIRONMENT_LABELS,
  CI_LIFECYCLE_STATUS_META,
  CI_OPERATIONAL_STATUS_META,
  CI_RELATIONSHIP_INVERSE_LABELS,
  CI_RELATIONSHIP_LABELS,
} from "@/modules/cmdb/constants";
import { getSpecSchemaForType } from "@/modules/cmdb/schemas";
import { hasPermission } from "@/lib/permissions";
import { OrganizationRole } from "@/types/database";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/shared/empty-state";
import { FeedbackBanner } from "@/components/shared/feedback-banner";
import { ConfirmModal } from "@/components/shared/confirm-modal";
import { CiSearchPicker } from "./ci-search-picker";

interface CiDetailsPanelProps {
  ci: ConfigurationItemDetails;
  ciTypes: CiTypeOption[];
  activeRole: OrganizationRole;
}

export function CiDetailsPanel({
  ci,
  ciTypes,
  activeRole,
}: CiDetailsPanelProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [showPicker, setShowPicker] = useState(false);
  const [removeRelId, setRemoveRelId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    variant: "success" | "error";
    message: string;
  } | null>(null);

  const canWrite = hasPermission(activeRole, "cmdb:write");
  const opMeta = CI_OPERATIONAL_STATUS_META[ci.operationalStatus];
  const lcMeta = CI_LIFECYCLE_STATUS_META[ci.lifecycleStatus];
  const critMeta = CI_CRITICALITY_META[ci.criticality];

  const specSchema = getSpecSchemaForType(ci.ciTypeSlug);
  const filledSpecs = specSchema.filter((field) => {
    const val = ci.specifications[field.key];
    return val !== undefined && val !== "";
  });

  function handleConfirmRemoveRelationship() {
    if (!removeRelId) return;
    startTransition(async () => {
      const res = await deleteCiRelationshipAction(removeRelId, ci.id);
      setRemoveRelId(null);
      if (!res.ok) {
        setFeedback({ variant: "error", message: res.error });
        return;
      }
      setFeedback({ variant: "success", message: "Relacionamento removido." });
      router.refresh();
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#2196F3] text-white">
            <Database className="h-5 w-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-bold text-[#263445]">{ci.name}</h2>
              <Badge variant={opMeta.variant}>{opMeta.label}</Badge>
              <Badge variant={lcMeta.variant}>{lcMeta.label}</Badge>
              <Badge variant={critMeta.variant}>
                Crit.: {critMeta.label}
              </Badge>
            </div>
            <p className="font-mono text-xs text-[#8291A5]">
              {ci.code} • {ci.ciTypeName} ({ci.ciCategory}) •{" "}
              {CI_ENVIRONMENT_LABELS[ci.environment]}
            </p>
          </div>
        </div>

        <Link href="/cmdb">
          <Button variant="outline">
            <ArrowLeft className="h-4 w-4" />
            Voltar ao CMDB
          </Button>
        </Link>
      </div>

      {feedback && (
        <FeedbackBanner variant={feedback.variant} message={feedback.message} />
      )}

      {ci.linkedAsset && (
        <Card className="border-[#BBDEFB] bg-[#E3F2FD]/50">
          <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="text-xs">
              <p className="font-semibold text-[#1976D2]">
                Registro Patrimonial Vinculado (IT Asset)
              </p>
              <p className="mt-0.5 text-[#263445]">
                <strong>{ci.linkedAsset.name}</strong> • Patrimônio:{" "}
                <span className="font-mono">{ci.linkedAsset.assetTag}</span>
              </p>
            </div>
            <Link href={`/assets/${ci.linkedAsset.id}`}>
              <Button variant="primary" size="sm">
                Ver ativo patrimonial
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
          </CardContent>
        </Card>
      )}

      {/* Informações Gerais, Responsabilidade & Localização */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Identificação, Classificação e Segurança</CardTitle>
            <CardDescription>
              Atributos comuns e operacionais registrados
            </CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2 text-sm">
            <div>
              <p className="text-xs text-[#8291A5]">Código / Alternativo</p>
              <p className="font-mono font-semibold text-[#263445]">
                {ci.code}
                {ci.alternativeName ? ` • ${ci.alternativeName}` : ""}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#8291A5]">Tipo / Subcategoria</p>
              <p className="font-medium text-[#263445]">
                {ci.ciTypeName}
                {ci.subcategory ? ` / ${ci.subcategory}` : ""}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#8291A5]">Fabricante / Modelo</p>
              <p className="font-medium text-[#263445]">
                {[ci.manufacturer, ci.model].filter(Boolean).join(" • ") ||
                  "Não informado"}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#8291A5]">Número de série</p>
              <p className="font-mono font-medium text-[#263445]">
                {ci.serialNumber || "Não aplicável / Não informado"}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#8291A5]">Classificação da informação</p>
              <p className="font-medium text-[#263445]">
                {ci.dataClassification
                  ? CI_DATA_CLASSIFICATION_LABELS[ci.dataClassification]
                  : "Interna"}{" "}
                • Exposto externamente:{" "}
                {ci.externalNetworkExposed ? "Sim" : "Não"}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#8291A5]">Disponibilidade esperada</p>
              <p className="font-medium text-[#263445]">
                {ci.expectedAvailability || "Não informada"}
              </p>
            </div>
            {ci.tags.length > 0 && (
              <div className="sm:col-span-2 flex flex-wrap gap-1.5">
                {ci.tags.map((tag) => (
                  <Badge key={tag} variant="neutral">
                    #{tag}
                  </Badge>
                ))}
              </div>
            )}
            <div className="sm:col-span-2">
              <p className="text-xs text-[#8291A5]">Descrição</p>
              <p className="mt-0.5 text-sm leading-relaxed text-[#263445]">
                {ci.description || "Nenhuma descrição registrada."}
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Responsabilidade e Localização</CardTitle>
            <CardDescription>Governança e datas</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div>
              <p className="text-xs text-[#8291A5]">Responsável pelo CI</p>
              <p className="font-medium text-[#263445]">
                {ci.ownerName || "Não atribuído"}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#8291A5]">Equipe / Departamento</p>
              <p className="font-medium text-[#263445]">
                {[ci.teamName, ci.department].filter(Boolean).join(" • ") ||
                  "Não informado"}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#8291A5]">Localização física</p>
              <p className="font-medium text-[#263445]">
                {[
                  ci.siteUnit,
                  ci.building,
                  ci.rackPosition,
                  ci.city,
                  ci.state,
                  ci.country,
                ]
                  .filter(Boolean)
                  .join(", ") ||
                  ci.location ||
                  "Não informada"}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#8291A5]">Cadastro / Atualização</p>
              <p className="text-xs font-medium text-[#263445]">
                {new Date(ci.createdAt).toLocaleString("pt-BR")}
                <br />
                Atualizado: {new Date(ci.updatedAt).toLocaleString("pt-BR")}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Especificações Especializadas do Tipo */}
      <Card>
        <CardHeader>
          <CardTitle>Especificações Técnicas ({ci.ciTypeName})</CardTitle>
          <CardDescription>
            Campos especializados preenchidos para esta categoria de CI
          </CardDescription>
        </CardHeader>
        <CardContent>
          {filledSpecs.length === 0 ? (
            <EmptyState
              title="Nenhuma especificação técnica preenchida"
              description="Edite este CI para preencher os atributos técnicos, de rede ou suporte específicos do tipo."
              className="min-h-[140px]"
            />
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 text-sm">
              {filledSpecs.map((field) => {
                const rawVal = ci.specifications[field.key];
                const formatted =
                  typeof rawVal === "boolean"
                    ? rawVal
                      ? "Sim"
                      : "Não"
                    : String(rawVal);

                return (
                  <div
                    key={field.key}
                    className="rounded-xl border border-[#E3EAF2] bg-[#F5F9FF]/60 p-3"
                  >
                    <p className="text-[11px] font-medium text-[#8291A5]">
                      {field.label}
                    </p>
                    <p className="mt-0.5 font-medium text-[#263445]">
                      {formatted}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Relacionamentos e Dependências */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-2">
          <div>
            <CardTitle>Relacionamentos e Dependências</CardTitle>
            <CardDescription>
              Conexões semânticas registradas dentro da organização ativa
            </CardDescription>
          </div>
          {canWrite && (
            <Button
              variant="soft"
              size="sm"
              onClick={() => setShowPicker((p) => !p)}
            >
              <Plus className="h-4 w-4" />
              {showPicker ? "Ocultar busca" : "Vincular CIs"}
            </Button>
          )}
        </CardHeader>

        <CardContent className="space-y-4">
          {showPicker && canWrite && (
            <CiSearchPicker
              sourceCiId={ci.id}
              ciTypes={ciTypes}
              onAdded={() => {
                setShowPicker(false);
                router.refresh();
              }}
            />
          )}

          {ci.relationships.length === 0 ? (
            <EmptyState
              title="Nenhum relacionamento registrado"
              description="Utilize o botão 'Vincular CIs' para relacionar este item a outros componentes da organização."
              className="min-h-[150px]"
            />
          ) : (
            <div className="overflow-x-auto rounded-xl border border-[#E3EAF2]">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#E3EAF2] bg-[#F5F9FF] text-xs font-semibold uppercase tracking-wider text-[#8291A5]">
                  <tr>
                    <th className="px-4 py-3">Relação / Direção</th>
                    <th className="px-4 py-3">CI Relacionado</th>
                    <th className="px-4 py-3">Tipo / Categoria</th>
                    <th className="px-4 py-3">Status do CI</th>
                    <th className="px-4 py-3">Descrição</th>
                    {canWrite && <th className="px-4 py-3 text-right">Ações</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E3EAF2] bg-white">
                  {ci.relationships.map((rel) => {
                    const relOpMeta =
                      CI_OPERATIONAL_STATUS_META[
                        rel.relatedCiOperationalStatus
                      ];
                    return (
                      <tr key={rel.id} className="hover:bg-[#F5F9FF]/60">
                        <td className="px-4 py-3 text-xs">
                          <div className="flex items-center gap-1.5 font-semibold text-[#263445]">
                            <Link2 className="h-3.5 w-3.5 text-[#2196F3]" />
                            {rel.direction === "outgoing"
                              ? CI_RELATIONSHIP_LABELS[rel.relationshipType]
                              : CI_RELATIONSHIP_INVERSE_LABELS[
                                  rel.relationshipType
                                ]}
                          </div>
                          <span className="text-[11px] text-[#8291A5]">
                            {rel.direction === "outgoing"
                              ? "Origem → Destino"
                              : "Destino ← Origem"}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <Link
                            href={`/cmdb/${rel.relatedCiId}`}
                            className="inline-flex items-center gap-1 font-semibold text-[#1976D2] hover:underline text-xs"
                          >
                            {rel.relatedCiName}
                            <ArrowRight className="h-3 w-3" />
                          </Link>
                          <p className="font-mono text-[11px] text-[#8291A5]">
                            {rel.relatedCiCode}
                          </p>
                        </td>
                        <td className="px-4 py-3 text-xs">
                          <p className="text-[#263445]">
                            {rel.relatedCiTypeName}
                          </p>
                          <p className="text-[#8291A5]">
                            {rel.relatedCiCategory}
                          </p>
                        </td>
                        <td className="px-4 py-3">
                          <Badge variant={relOpMeta.variant}>
                            {relOpMeta.label}
                          </Badge>
                        </td>
                        <td className="px-4 py-3 text-xs text-[#8291A5]">
                          {rel.description || rel.notes || "—"}
                        </td>
                        {canWrite && (
                          <td className="px-4 py-3 text-right">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => setRemoveRelId(rel.id)}
                              title="Remover relacionamento"
                            >
                              <Trash2 className="h-4 w-4 text-[#C62828]" />
                            </Button>
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Histórico de Auditoria do CI */}
      <Card>
        <CardHeader>
          <CardTitle>Histórico de Alterações (Auditoria)</CardTitle>
          <CardDescription>
            Eventos registrados para este item na organização ativa
          </CardDescription>
        </CardHeader>
        <CardContent>
          {ci.history.length === 0 ? (
            <EmptyState
              title="Sem registros de histórico visíveis"
              description="As alterações futuras ou registros autorizados aparecerão aqui."
              className="min-h-[120px]"
            />
          ) : (
            <ul className="divide-y divide-[#E3EAF2]">
              {ci.history.map((h) => (
                <li key={h.id} className="flex items-start gap-3 py-3 text-xs">
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#E3F2FD] text-[#1976D2]">
                    <Activity className="h-3.5 w-3.5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-[#263445]">
                      {h.description}
                    </p>
                    <p className="mt-0.5 text-[#8291A5]">
                      {h.actorName} •{" "}
                      {new Date(h.createdAt).toLocaleString("pt-BR")}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <ConfirmModal
        open={Boolean(removeRelId)}
        title="Remover relacionamento?"
        description="O vínculo entre os Configuration Items será removido e a operação será registrada na auditoria."
        confirmLabel="Remover"
        destructive
        loading={isPending}
        onConfirm={handleConfirmRemoveRelationship}
        onCancel={() => setRemoveRelId(null)}
      />
    </div>
  );
}
