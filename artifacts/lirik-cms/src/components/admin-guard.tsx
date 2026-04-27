import type { ReactNode } from "react";
import { Redirect } from "wouter";
import { Loader2 } from "lucide-react";
import { useAuthStatus } from "@/lib/auth";

export function AdminGuard({ children }: { children: ReactNode }) {
  const { data, isLoading } = useAuthStatus();

  if (isLoading) {
    return (
      <div className="flex min-h-[60dvh] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!data) {
    return <Redirect to="/admin/login" />;
  }

  if (!data.hasAdmin) {
    return <Redirect to="/admin/setup" />;
  }

  if (!data.signedIn) {
    return <Redirect to="/admin/login" />;
  }

  return <>{children}</>;
}
