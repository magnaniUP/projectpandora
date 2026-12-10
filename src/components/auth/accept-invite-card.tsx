"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Loader2 } from "lucide-react";
import { acceptInvitationAction } from "@/lib/auth/actions";
import { Button } from "@/components/ui/button";
import { FeedbackBanner } from "@/components/shared/feedback-banner";

interface AcceptInviteCardProps {
  token: string;
}

export function AcceptInviteCard({ token }: AcceptInviteCardProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function handleAccept() {
    setErrorMessage(null);
    setLoading(true);
    try {
      const result = await acceptInvitationAction(token);
      if (!result.ok) {
        setErrorMessage(result.error);
        return;
      }
      router.push("/dashboard");
      router.refresh();
    } catch {
      setErrorMessage("Erro ao processar o aceite do convite.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-4">
      {errorMessage && (
        <FeedbackBanner variant="error" message={errorMessage} />
      )}
      <Button
        type="button"
        variant="primary"
        size="lg"
        onClick={handleAccept}
        disabled={loading}
        className="w-full"
      >
        {loading ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Validando convite...
          </>
        ) : (
          <>
            <CheckCircle2 className="h-4 w-4" />
            Aceitar convite e acessar organização
          </>
        )}
      </Button>
    </div>
  );
}
