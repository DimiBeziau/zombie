import { TabBar } from "@/components/tab-bar";
import { pendingCount } from "@/lib/data";
import { requireUser } from "@/lib/session";
import { RegisterSW } from "@/components/register-sw";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  return (
    <>
      <div className="mx-auto min-h-dvh max-w-3xl px-4 pb-28 pt-[max(1rem,env(safe-area-inset-top))]">{children}</div>
      <TabBar badge={pendingCount(user.id)} />
      <RegisterSW />
    </>
  );
}
