"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Building2, Loader2, Plus, X } from "lucide-react";
import { AssetSupplierRow } from "@/modules/assets/queries";
import { createSupplierAction } from "@/modules/assets/actions";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { FeedbackBanner } from "@/components/shared/feedback-banner";

interface SuppliersModalProps {
  open: boolean;
  suppliers: AssetSupplierRow[];
  canWrite: boolean;
  onClose: () => void;
}

export function SuppliersModal({
  open,
  suppliers,
  canWrite,
  onClose,
}: SuppliersModalProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [corporateName, setCorporateName] = useState("");
  const [tradeName, setTradeName] = useState("");
  const [taxId, setTaxId] = useState("");
  const [contactName, setContactName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [feedback, setFeedback] = useState<{
    variant: "success" | "error";
    message: string;
  } | null>(null);

  if (!open) return null;

  function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);

    startTransition(async () => {
      const res = await createSupplierAction({
        corporateName,
        tradeName,
        taxId,
        contactName,
        email,
        phone,
      });

      if (!res.ok) {
        setFeedback({ variant: "error", message: res.error });
        return;
      }

      setCorporateName("");
      setTradeName("");
      setTaxId("");
      setContactName("");
      setEmail("");
      setPhone("");
      setFeedback({
        variant: "success",
        message: "Fornecedor cadastrado com sucesso.",
      });
      router.refresh();
    });
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#263445]/45 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
    >
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#E3EAF2] bg-white p-6 shadow-xl space-y-5">
        <div className="flex items-center justify-between border-b border-[#E3EAF2] pb-3">
          <div className="flex items-center gap-2">
            <Building2 className="h-5 w-5 text-[#2196F3]" />
            <h3 className="text-base font-bold text-[#263445]">
              Fornecedores de Ativos ({suppliers.length})
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-[#8291A5] hover:bg-[#F5F9FF] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {feedback && (
          <FeedbackBanner variant={feedback.variant} message={feedback.message} />
        )}

        {canWrite && (
          <form
            onSubmit={handleCreate}
            className="rounded-xl border border-[#E3EAF2] bg-[#F5F9FF]/70 p-4 space-y-3"
          >
            <p className="text-xs font-semibold text-[#263445]">
              Cadastrar novo fornecedor
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <input
                type="text"
                required
                value={corporateName}
                onChange={(e) => setCorporateName(e.target.value)}
                placeholder="Nome empresarial *"
                className="h-9 rounded-xl border border-[#E3EAF2] bg-white px-3 text-xs focus:border-[#2196F3] focus:outline-none"
              />
              <input
                type="text"
                value={tradeName}
                onChange={(e) => setTradeName(e.target.value)}
                placeholder="Nome comercial"
                className="h-9 rounded-xl border border-[#E3EAF2] bg-white px-3 text-xs focus:border-[#2196F3] focus:outline-none"
              />
              <input
                type="text"
                value={taxId}
                onChange={(e) => setTaxId(e.target.value)}
                placeholder="CNPJ / Tax ID"
                className="h-9 rounded-xl border border-[#E3EAF2] bg-white px-3 text-xs focus:border-[#2196F3] focus:outline-none"
              />
              <input
                type="text"
                value={contactName}
                onChange={(e) => setContactName(e.target.value)}
                placeholder="Contato"
                className="h-9 rounded-xl border border-[#E3EAF2] bg-white px-3 text-xs focus:border-[#2196F3] focus:outline-none"
              />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="E-mail"
                className="h-9 rounded-xl border border-[#E3EAF2] bg-white px-3 text-xs focus:border-[#2196F3] focus:outline-none"
              />
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Telefone"
                className="h-9 rounded-xl border border-[#E3EAF2] bg-white px-3 text-xs focus:border-[#2196F3] focus:outline-none"
              />
            </div>
            <div className="flex justify-end">
              <Button type="submit" variant="primary" size="sm" disabled={isPending}>
                {isPending ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Plus className="h-3.5 w-3.5" />
                )}
                Adicionar fornecedor
              </Button>
            </div>
          </form>
        )}

        <div className="divide-y divide-[#E3EAF2] rounded-xl border border-[#E3EAF2]">
          {suppliers.length === 0 ? (
            <p className="p-4 text-center text-xs text-[#8291A5]">
              Nenhum fornecedor cadastrado.
            </p>
          ) : (
            suppliers.map((s) => (
              <div
                key={s.id}
                className="flex items-center justify-between gap-3 px-4 py-3 text-xs"
              >
                <div>
                  <p className="font-semibold text-[#263445]">
                    {s.corporateName}
                    {s.tradeName ? ` (${s.tradeName})` : ""}
                  </p>
                  <p className="text-[#8291A5]">
                    {[s.taxId, s.email, s.phone].filter(Boolean).join(" • ") ||
                      "Sem dados adicionais"}
                  </p>
                </div>
                <Badge variant={s.status === "active" ? "success" : "neutral"}>
                  {s.status === "active" ? "Ativo" : "Inativo"}
                </Badge>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
