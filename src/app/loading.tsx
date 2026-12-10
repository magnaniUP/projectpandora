import { LoadingState } from "@/components/shared/loading-state";

export default function GlobalLoading() {
  return (
    <div className="min-h-screen bg-[#F5F9FF] p-6 flex items-center justify-center">
      <div className="w-full max-w-md">
        <LoadingState />
      </div>
    </div>
  );
}
