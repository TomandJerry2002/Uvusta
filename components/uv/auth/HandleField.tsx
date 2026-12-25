"use client";

import type React from "react";

export type HandleFieldProps = {
  value: string;
  status: "idle" | "checking" | "available" | "problem";
  message: string;
  onChange: (value: string) => void;
};

// The @handle under the name on onboarding step 1: editable, checked as you type.
export function HandleField({ value, status, message, onChange }: HandleFieldProps) {
  const bad = status === "problem";
  return (
    <div style={{ width: "100%", margin: "-30px 0 4px", display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
      <label style={{ display: "flex", alignItems: "baseline", justifyContent: "center", gap: 1, maxWidth: "100%", fontSize: 18, color: "var(--u-tx2)" }}>
        <span aria-hidden="true">@</span>
        <input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-label="Your handle"
          aria-invalid={bad}
          aria-describedby="uv-handle-msg"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          maxLength={31}
          size={Math.max(4, value.length + 1)}
          // Sized to its text (field-sizing), so "@handle" stays centred; `size` is the fallback.
          style={{ minWidth: "2ch", maxWidth: "100%", padding: 0, border: 0, background: "transparent", color: "var(--u-tx)", caretColor: "var(--u-ac)", fontSize: 18, fontWeight: 500, outline: "none", ...({ fieldSizing: "content" } as React.CSSProperties) }}
        />
      </label>
      <span id="uv-handle-msg" role={bad ? "alert" : undefined} aria-live="polite" style={{ minHeight: 18, fontSize: 13, color: bad ? "#FF6B5E" : "var(--u-mu)" }}>
        {message}
      </span>
    </div>
  );
}
