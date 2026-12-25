"use client";

import { useRef } from "react";
import type { AuthProviderId } from "@/lib/auth/providers";
import { SignInButtons } from "./SignInButtons";

export type AccountSectionProps = {
  signedIn: boolean;
  authEnabled: boolean;
  name: string;
  handle: string;
  initials: string;
  avatarUrl: string | null;
  canRevertAvatar: boolean;
  avatarBusy: boolean;
  avatarError: string;
  providers: readonly { id: AuthProviderId; label: string }[];
  signInBusy: AuthProviderId | null;
  onSignIn: (id: AuthProviderId) => void;
  onSignOut: () => void;
  onPickAvatar: (file: File) => void;
  onRevertAvatar: () => void;
};

// The Account section at the top of Settings, in the existing st-* styles.
export function AccountSection(p: AccountSectionProps) {
  const file = useRef<HTMLInputElement>(null);
  if (!p.signedIn) {
    return (
      <section aria-labelledby="st-ac" className="st-sec">
        <h3 id="st-ac" className="st-h3">Account</h3>
        <div className="st-row">
          <span className="st-rt">
            <span className="st-rl">Sign in</span>
            <span className="st-note" style={{ margin: 0 }}>
              {p.authEnabled ? "Save edits, follow editors and post your own" : "Sign-in isn’t set up on this server yet"}
            </span>
          </span>
          {p.authEnabled ? <SignInButtons providers={p.providers} onPick={p.onSignIn} busy={p.signInBusy} variant="row" /> : null}
        </div>
      </section>
    );
  }
  return (
    <section aria-labelledby="st-ac" className="st-sec">
      <h3 id="st-ac" className="st-h3">Account</h3>
      <div className="st-row">
        <span
          aria-hidden="true"
          style={{ flex: "none", width: 48, height: 48, borderRadius: "50%", overflow: "hidden", background: "linear-gradient(140deg,#3A3F7A,#16182C)", color: "#F2F2F3", fontSize: 16, fontWeight: 600, display: "grid", placeItems: "center", opacity: p.avatarBusy ? 0.5 : 1, transition: "opacity .2s ease" }}
        >
          {p.avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={p.avatarUrl} alt="" referrerPolicy="no-referrer" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
          ) : (
            p.initials
          )}
        </span>
        <span className="st-rt" style={{ minWidth: 0 }}>
          <span className="st-rl" style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{p.name}</span>
          <span className="st-note" style={{ margin: 0 }}>@{p.handle}</span>
        </span>
        <button type="button" onClick={p.onSignOut} className="st-replay" style={{ flex: "none" }}>
          Sign out
        </button>
      </div>
      <div className="st-row">
        <span className="st-rt">
          <span className="st-rl">Profile photo</span>
          <span className="st-note" style={{ margin: 0 }} role={p.avatarError ? "alert" : undefined}>
            {p.avatarError || (p.canRevertAvatar ? "Your own photo" : "From your Google account")}
          </span>
        </span>
        {p.canRevertAvatar ? (
          <button type="button" onClick={p.onRevertAvatar} disabled={p.avatarBusy} className="st-replay" style={{ flex: "none" }}>
            Use Google photo
          </button>
        ) : null}
        <button type="button" onClick={() => file.current?.click()} disabled={p.avatarBusy} className="st-replay" style={{ flex: "none" }}>
          {p.avatarBusy ? "Uploading…" : "Upload"}
        </button>
        <input
          ref={file}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          aria-label="Upload a profile photo"
          style={{ position: "absolute", width: 1, height: 1, opacity: 0, overflow: "hidden", clipPath: "inset(50%)" }}
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (f) p.onPickAvatar(f);
          }}
        />
      </div>
    </section>
  );
}
