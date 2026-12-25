"use client";

// Everything the (ported) app logic needs from the outside world, in one object so
// tests can pass a fake. See tests/app/onboarding.test.tsx.
import { authAvailable, signInWith, signOut } from "@/lib/auth/client";
import { AUTH_PROVIDERS, type AuthProviderId } from "@/lib/auth/providers";
import { checkHandle, saveOnboarding, saveSettings } from "@/lib/profile/actions";
import { uploadAvatar, revertToGoogleAvatar } from "@/lib/profile/avatar-upload";
import type { OnboardingInput, SettingsInput } from "@/lib/profile/schemas";

export const INTRO_COOKIE = "uv-intro";

export type UvApi = {
  providers: readonly { id: AuthProviderId; label: string }[];
  authAvailable: () => boolean;
  signIn: (provider: AuthProviderId, next: string) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
  checkHandle: typeof checkHandle;
  saveOnboarding: (input: OnboardingInput) => ReturnType<typeof saveOnboarding>;
  saveSettings: (input: SettingsInput) => ReturnType<typeof saveSettings>;
  uploadAvatar: typeof uploadAvatar;
  revertToGoogleAvatar: typeof revertToGoogleAvatar;
  /** Remembers on this device that the intro was seen or skipped. */
  markIntroSeen: () => void;
};

export const browserApi: UvApi = {
  providers: AUTH_PROVIDERS,
  authAvailable,
  signIn: signInWith,
  signOut,
  checkHandle,
  saveOnboarding,
  saveSettings,
  uploadAvatar,
  revertToGoogleAvatar,
  markIntroSeen: () => {
    document.cookie = `${INTRO_COOKIE}=seen; Max-Age=31536000; Path=/; SameSite=Lax`;
  },
};
