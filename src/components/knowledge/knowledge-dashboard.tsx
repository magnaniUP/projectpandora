import {
  AlertTriangle,
  Archive,
  BookOpen,
  CheckCircle2,
  Clock,
  Eye,
  FileEdit,
  ThumbsDown,
} from "lucide-react";
import { KnowledgeDashboardMetrics } from "@/modules/knowledge/queries";
import {
  ARTICLE_STATUS_META,
  ARTICLE_TYPE_LABELS,
} from "@/modules/knowledge/constants";
import { Card } from "@/components/ui/card";

export function KnowledgeDashboard({
  metrics,
}: {
  metrics: KnowledgeDashboardMetrics;
}) {
  const kpis = [
    {
      label: "Total / Publicados",
      value: `${metrics.total} / ${metrics.publishedCount}`,
      sub: `${metrics.draftCount} rascunhos · ${metrics.archivedCount} arquivados`,
      icon: <BookOpen className="h-5 w-5 text-[#2196F3]" />,
      bg: "bg-[#E3F2FD]",
    },
    {
      label: "Em Revisão / Aprovação",
      value: `${metrics.inReviewCount} / ${metrics.pendingApprovalCount}`,
      sub: `${metrics.dueForReviewCount} próximos da revisão`,
      icon: <Clock className="h-5 w-5 text-[#1976D2]" />,
      bg: "bg-[#E3F2FD]",
    },
    {
      label: "Expirados / Aval. Negativas",
      value: `${metrics.expiredCount} / ${metrics.negativeFeedbackCount}`,
      sub: "Artigos que requerem atenção editorial",
      icon: <AlertTriangle className="h-5 w-5 text-amber-600" />,
      bg: "bg-amber-50",
    },
    {
      label: "Mais Visualizados",
      value: metrics.topViewed[0]?.viewsCount ?? 0,
      sub: metrics.topViewed[0]?.title ?? "Sem visualizações ainda",
      icon: <Eye className="h-5 w-5 text-emerald-600" />,
      bg: "bg-emerald-50",
    },
  ];

  const maxCat = Math.max(1, ...metrics.byCategory.map((c) => c.count));

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((item) => (
          <Card key={item.label} className="border-[#E3EAF2] bg-white p-4 shadow-sm">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-wide text-[#607286]">
                  {item.label}
                </p>
                <p className="mt-1.5 text-2xl font-bold text-[#263445]">
                  {item.value}
                </p>
                <p className="mt-1 truncate text-xs text-[#7A8CA0]">{item.sub}</p>
              </div>
              <div className={`shrink-0 rounded-xl p-2.5 ${item.bg}`}>
                {item.icon}
              </div>
            </div>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="border-[#E3EAF2] bg-white p-4">
          <h3 className="text-xs font-bold uppercase tracking-wide text-[#607286]">
            Artigos por Categoria
          </h3>
          <div className="mt-3 space-y-2">
            {metrics.byCategory.length === 0 ? (
              <p className="text-xs text-[#7A8CA0]">Nenhum artigo cadastrado.</p>
            ) : (
              metrics.byCategory.map((c) => (
                <div key={c.name} className="space-y-1">
                  <div className="flex justify-between text-xs font-medium text-[#263445]">
                    <span>{c.name}</span>
                    <span className="font-bold">{c.count}</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[#EEF3F8]">
                    <div
                      className="h-full rounded-full bg-[#2196F3]"
                      style={{ width: `${Math.round((c.count / maxCat) * 100)}%` }}
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>

        <Card className="border-[#E3EAF2] bg-white p-4">
          <h3 className="text-xs font-bold uppercase tracking-wide text-[#607286]">
            Por Status e Tipo
          </h3>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {metrics.byStatus.map((s) => (
              <span
                key={s.key}
                className="inline-flex items-center gap-1 rounded-full bg-[#E3F2FD] px-2.5 py-1 text-[11px] font-semibold text-[#1976D2]"
              >
                {s.key === "published" ? (
                  <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                ) : s.key === "archived" ? (
                  <Archive className="h-3 w-3" />
                ) : (
                  <FileEdit className="h-3 w-3" />
                )}
                {ARTICLE_STATUS_META[s.key].label}: {s.count}
              </span>
            ))}
          </div>
          <div className="mt-3 space-y-1 text-xs">
            {metrics.byType.slice(0, 4).map((t) => (
              <div
                key={t.key}
                className="flex justify-between rounded-lg bg-[#F5F9FF] px-3 py-1"
              >
                <span className="text-[#435366]">
                  {ARTICLE_TYPE_LABELS[t.key]}
                </span>
                <span className="font-bold text-[#1976D2]">{t.count}</span>
              </div>
            ))}
          </div>
        </Card>

        <Card className="border-[#E3EAF2] bg-white p-4">
          <h3 className="text-xs font-bold uppercase tracking-wide text-[#607286]">
            Top Artigos Visualizados
          </h3>
          <div className="mt-3 space-y-2 text-xs">
            {metrics.topViewed.length === 0 ? (
              <p className="text-[#7A8CA0]">Nenhuma visualização registrada.</p>
            ) : (
              metrics.topViewed.map((a) => (
                <div
                  key={a.id}
                  className="flex items-center justify-between rounded-lg bg-[#F5F9FF] px-3 py-1.5"
                >
                  <span className="truncate font-medium text-[#263445] pr-2">
                    {a.articleNumber} — {a.title}
                  </span>
                  <span className="shrink-0 font-bold text-[#1976D2]">
                    {a.viewsCount}
                  </span>
                </div>
              ))
            )}
            <div className="flex items-center gap-1.5 pt-1 text-[11px] text-[#7A8CA0]">
              <ThumbsDown className="h-3.5 w-3.5 text-amber-500" />
              <span>Conteúdo sanitizado contra XSS no servidor.</span>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
