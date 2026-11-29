"use client";

import type { ReactNode } from "react";
import { UserButton } from "@clerk/nextjs";
import { useUserSync } from "@/hooks/use-user-sync";

// Shows the app only to users an Admin has activated. Everyone else who signs
// in sees a "Waiting for access" screen and can still sign out.
export function AccessGate({ children }: { children: ReactNode }) {
  const currentUser = useUserSync();

  if (!currentUser) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-primary" />
      </div>
    );
  }

  if (!currentUser.isActive) {
    return (
      <div className="flex min-h-screen items-center justify-center p-6">
        <div className="flex max-w-sm flex-col items-center gap-4 text-center">
          <p className="text-base font-semibold">Waiting for access</p>
          <p className="text-sm text-muted-foreground">
            Your account is set up. An Admin needs to activate it on the Users page before you can see grant data.
          </p>
          <UserButton />
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
