import Link from "next/link";
import { ArrowLeft, CheckCircle2, Info } from "lucide-react";
import { ModulePlaceholderInfo } from "@/types";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

interface ModulePlaceholderProps {
  info: ModulePlaceholderInfo;
}

export function ModulePlaceholder({ info }: ModulePlaceholderProps) {
  return (
    <div className="space-y-6">
      <Card className="border-[#BBDEFB] bg-gradient-to-r from-[#E3F2FD] to-white">
        <CardContent className="flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="primary">Módulo Enterprise CMDB</Badge>
              <Badge variant="neutral">{info.stageTag}</Badge>
            </div>
            <h2 className="text-xl font-bold text-[#263445]">{info.title}</h2>
            <p className="text-sm text-[#8291A5]">{info.subtitle}</p>
          </div>

          <Link href="/dashboard" className="shrink-0">
            <Button variant="outline" size="md">
              <ArrowLeft className="h-4 w-4" />
              Voltar à Visão geral
            </Button>
          </Link>
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Escopo planejado do módulo</CardTitle>
            <CardDescription>
              Estrutura preparada para implementação nas próximas etapas
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm leading-relaxed text-[#263445]">
              {info.description}
            </p>

            <div className="space-y-2.5 pt-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-[#8291A5]">
                Capacidades previstas
              </p>
              <ul className="space-y-2">
                {info.plannedCapabilities.map((cap) => (
                  <li
                    key={cap}
                    className="flex items-start gap-2.5 rounded-xl bg-[#F5F9FF] p-3 text-sm text-[#263445] border border-[#E3EAF2]"
                  >
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#2196F3]" />
                    <span>{cap}</span>
                  </li>
                ))}
              </ul>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Status do Módulo</CardTitle>
            <CardDescription>Arquitetura e navegação</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-xs leading-relaxed text-[#8291A5]">
            <div className="flex items-start gap-2 rounded-xl bg-[#E3F2FD]/60 p-3 text-[#1976D2]">
              <Info className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                Esta rota já está integrada à navegação principal, ao layout responsivo e à identidade visual azul-claro da plataforma.
              </span>
            </div>
            <p>
              Nenhuma integração com banco de dados, autenticação ou motor de descoberta foi ativada nesta etapa, mantendo a base limpa para evolução incremental.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
