"use client";

import { useEffect, useRef } from "react";
import type { AuthProviderId } from "@/lib/auth/providers";
import { SignInButtons } from "./SignInButtons";

export type SignInDialogProps = {
  title: string;
  text: string;
  providers: readonly { id: AuthProviderId; label: string }[];
  busy: AuthProviderId | null;
  error: string;
  onPick: (id: AuthProviderId) => void;
  onClose: () => void;
};

// Shown when a signed-out visitor likes, saves, follows, creates or opens their boards.
// Built from the onboarding card's look (uv-ocard, owl, type scale, buttons).
export function SignInDialog({ title, text, providers, busy, error, onPick, onClose }: SignInDialogProps) {
  const card = useRef<HTMLDivElement>(null);
  useEffect(() => {
    card.current?.querySelector<HTMLButtonElement>("button")?.focus({ preventScroll: true });
  }, []);
  return (
    <>
      <div onClick={onClose} aria-hidden="true" className="uv-fade in" style={{ position: "fixed", inset: 0, zIndex: 98, background: "rgba(6,6,8,.5)", backdropFilter: "blur(4px)" }} />
      <div
        ref={card}
        role="dialog"
        aria-modal="true"
        aria-labelledby="uv-signin-h"
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            e.preventDefault();
            onClose();
          }
        }}
        className="uv-ocard"
        style={{ position: "fixed", left: "50%", top: "50%", zIndex: 99, width: 540, maxWidth: "calc(100vw - 32px)", maxHeight: "calc(100vh - 48px)", overflow: "hidden auto", scrollbarWidth: "none", borderRadius: 32, background: "var(--u-sf)", border: "1px solid rgba(var(--u-ink),.07)", boxShadow: "0 60px 140px -40px rgba(0,0,0,.95)" }}
      >
        <div style={{ position: "relative", display: "flex", flexDirection: "column", alignItems: "center", gap: 22, padding: "44px 44px 34px" }}>
          <span className="uv-owl">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/assets/uvusta-owl.png" alt="" style={{ display: "block", height: 36, width: "auto" }} />
          </span>
          <div className="uv-oin" style={{ width: "100%", display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
            <h2 id="uv-signin-h" style={{ margin: 0, fontSize: 29, fontWeight: 600, letterSpacing: "-.025em", lineHeight: 1.15, color: "var(--u-tx)", textAlign: "center", textWrap: "balance" }}>
              {title}
            </h2>
            <p style={{ margin: "0 0 18px", fontSize: 16, lineHeight: 1.5, color: "var(--u-tx2)", textAlign: "center", textWrap: "balance" }}>{text}</p>
            <SignInButtons providers={providers} onPick={onPick} busy={busy} />
            {error ? (
              <span role="alert" style={{ fontSize: 13, color: "#FF6B5E", textAlign: "center" }}>
                {error}
              </span>
            ) : null}
            <button type="button" onClick={onClose} style={{ border: 0, background: "transparent", color: "var(--u-tx2)", fontSize: 16, cursor: "pointer", padding: 8 }}>
              Not now
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
