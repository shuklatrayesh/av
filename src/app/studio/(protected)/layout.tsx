import { redirect } from "next/navigation";
import { StudioProvider } from "@/components/studio/StudioContext";
import { StudioShell } from "@/components/studio/StudioShell";
import { getServerSession } from "@/lib/server/auth";

export const dynamic = "force-dynamic";

export default async function ProtectedStudioLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getServerSession();
  if (!session) {
    redirect("/studio/login");
  }

  return (
    <StudioProvider>
      <StudioShell>{children}</StudioShell>
    </StudioProvider>
  );
}
