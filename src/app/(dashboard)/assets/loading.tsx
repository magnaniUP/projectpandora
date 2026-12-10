import { LoadingState } from "@/components/shared/loading-state";

export default function AssetsLoading() {
  return (
    <LoadingState
      title="Carregando Ativos..."
      description="Consultando os ativos patrimoniais da organização ativa."
    />
  );
}
