import { LoadingState } from "@/components/shared/loading-state";

export default function DashboardLoading() {
  return (
    <LoadingState
      title="Carregando Dashboard..."
      description="Consultando os indicadores reais da organização ativa."
    />
  );
}
