"use client";

import type { AuthProviderId } from "@/lib/auth/providers";
import { ProviderIcon } from "./ProviderIcon";

export type SignInButtonsProps = {
  providers: readonly { id: AuthProviderId; label: string }[];
  onPick: (id: AuthProviderId) => void;
  /** The provider whose sign-in is starting (the browser is about to leave). */
  busy: AuthProviderId | null;
  /** "card": the onboarding card's main button. "row": the Settings pill. */
  variant?: "card" | "row";
};

// One button per configured provider (lib/auth/providers.ts).
export function SignInButtons({ providers, onPick, busy, variant = "card" }: SignInButtonsProps) {
  return (
    <>
      {providers.map((p) =>
        variant === "card" ? (
          <button
            key={p.id}
            type="button"
            onClick={() => onPick(p.id)}
            disabled={!!busy}
            aria-busy={busy === p.id}
            className="uv-tb"
            style={{ width: "100%", height: 52, border: 0, borderRadius: 999, background: "var(--u-tx)", color: "var(--u-bg)", fontSize: 16, fontWeight: 600, cursor: busy ? "default" : "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 10 }}
          >
            <ProviderIcon id={p.id} />
            {busy === p.id ? `Opening ${p.label.replace(/^Continue with /, "")}…` : p.label}
          </button>
        ) : (
          <button key={p.id} type="button" onClick={() => onPick(p.id)} disabled={!!busy} aria-busy={busy === p.id} className="st-replay" style={{ display: "inline-flex", alignItems: "center", gap: 8, flex: "none" }}>
            <ProviderIcon id={p.id} size={15} />
            {busy === p.id ? "Opening…" : p.label}
          </button>
        ),
      )}
    </>
  );
}
