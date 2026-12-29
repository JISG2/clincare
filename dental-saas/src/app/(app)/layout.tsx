import type { ReactNode } from "react";
import { requireUser } from "@/lib/auth/session";
import { MobileNav, SidebarNav } from "@/components/sidebar-nav";

export default async function AppLayout({ children }: { children: ReactNode }) {
  const user = await requireUser();
  return (
    <div className="min-h-screen">
      <SidebarNav user={user} />
      <MobileNav user={user} />
      <main className="md:pl-60">
        <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </div>
      </main>
    </div>
  );
}
