import { LoadingState } from "@/components/shared/loading-state";

export default function CmdbLoading() {
  return (
    <LoadingState
      title="Carregando CMDB..."
      description="Consultando os Configuration Items da organização ativa."
    />
  );
}
