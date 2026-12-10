import { getPlatformSetupStatus } from "@/lib/auth/platform-setup";
import { PlatformSetupForm } from "@/components/auth/platform-setup-form";

export const dynamic = "force-dynamic";

export default async function PlatformSetupPage() {
  const status = await getPlatformSetupStatus();

  return (
    <PlatformSetupForm
      initialized={status.initialized}
      secretConfigured={status.secretConfigured}
    />
  );
}
