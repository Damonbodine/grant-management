import type { ReactNode } from "react";
import { SidebarProvider, SidebarInset, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
import { Separator } from "@/components/ui/separator";
import { DemoMode } from "@/components/demo-mode";
import { AccessGate } from "@/components/access-gate";

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <AccessGate>
      <SidebarProvider>
        <AppSidebar />
        <SidebarInset>
          <header className="flex h-16 shrink-0 items-center gap-2 border-b px-4">
            <SidebarTrigger className="-ml-1" />
            <Separator orientation="vertical" className="mr-2 h-4" />
          </header>
          <main className="flex flex-1 flex-col gap-4 p-4">
            {children}
          </main>
          <DemoMode />
        </SidebarInset>
      </SidebarProvider>
    </AccessGate>
  );
}
