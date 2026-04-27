import type { ReactNode } from "react";
import { Redirect } from "wouter";
import { Show } from "@clerk/react";

const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

export function AdminGuard({ children }: { children: ReactNode }) {
  return (
    <>
      <Show when="signed-in">{children}</Show>
      <Show when="signed-out">
        <Redirect to={`/sign-in?redirect_url=${encodeURIComponent(window.location.pathname)}`} />
      </Show>
    </>
  );
}

export { basePath };
