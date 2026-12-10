export default function KnowledgeDetailLoading() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="h-32 rounded-2xl border border-[#E3EAF2] bg-white" />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="h-96 rounded-2xl border border-[#E3EAF2] bg-white lg:col-span-2" />
        <div className="h-96 rounded-2xl border border-[#E3EAF2] bg-white" />
      </div>
    </div>
  );
}
