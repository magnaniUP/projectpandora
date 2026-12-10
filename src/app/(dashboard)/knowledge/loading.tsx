export default function KnowledgeLoading() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="h-28 rounded-2xl border border-[#E3EAF2] bg-white" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="h-24 rounded-2xl border border-[#E3EAF2] bg-white" />
        <div className="h-24 rounded-2xl border border-[#E3EAF2] bg-white" />
        <div className="h-24 rounded-2xl border border-[#E3EAF2] bg-white" />
        <div className="h-24 rounded-2xl border border-[#E3EAF2] bg-white" />
      </div>
      <div className="h-96 rounded-2xl border border-[#E3EAF2] bg-white" />
    </div>
  );
}
