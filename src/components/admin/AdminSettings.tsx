"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  UserRound,
  LockKeyhole,
  ShieldCheck,
  KeyRound,
  Monitor,
  Sparkles,
  Play,
  ArrowUpRight,
  Check,
  CircleAlert,
  LoaderCircle,
  Copy,
  Download,
  LogOut,
} from "lucide-react";
import type { AdminProfile } from "@/lib/admin-shared";
import { BrandMark } from "@/components/Brand";
import PasswordField from "./PasswordField";
import StoragePanel from "./StoragePanel";

type Feedback = { section: string; ok: boolean; message: string } | null;
export default function AdminSettings({
  profile,
  sessionCount,
  storage,
  quota,
  adsConfigured,
  streaming = false,
}: {
  profile: AdminProfile;
  sessionCount: number;
  storage: number;
  quota: number;
  adsConfigured: boolean;
  streaming?: boolean;
}) {
  const [busy, setBusy] = useState("");
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [recoveryCode, setRecoveryCode] = useState("");
  const [copied, setCopied] = useState(false);
  const router = useRouter();
  async function submit(event: React.FormEvent<HTMLFormElement>, action: string) {
    event.preventDefault();
    setBusy(action);
    setFeedback(null);
    const form = event.currentTarget;
    const fields = Object.fromEntries(new FormData(form));
    try {
      const response = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...fields, introEnabled: fields.introEnabled === "on", action }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Settings could not be saved.");
      if (action === "profile") {
        try {
          localStorage.setItem("veltrio-intro-enabled", String(fields.introEnabled === "on"));
        } catch {}
      } else form.reset();
      if (action === "recovery") setRecoveryCode(data.recoveryCode);
      setFeedback({
        section: action,
        ok: true,
        message:
          data.message ||
          (action === "profile"
            ? "Your preferences have been saved."
            : "New recovery code generated. Save it somewhere safe."),
      });
      router.refresh();
    } catch (error) {
      setFeedback({
        section: action,
        ok: false,
        message: error instanceof Error ? error.message : "Unable to save settings.",
      });
    } finally {
      setBusy("");
    }
  }
  function message(section: string) {
    return feedback?.section === section ? (
      <div role={feedback.ok ? "status" : "alert"} className={`form-message ${feedback.ok ? "success" : ""}`}>
        {feedback.ok ? <Check size={16} className="shrink-0" /> : <CircleAlert size={16} className="shrink-0" />}
        {feedback.message}
      </div>
    ) : null;
  }
  function downloadRecovery() {
    const url = URL.createObjectURL(
      new Blob(
        [
          `VELTRIO — PRIVATE RECOVERY CODE\n\nAccount: ${profile.email}\nCode: ${recoveryCode}\n\nStore this securely. This code can reset your password once.\nNever share it. Generate a fresh code after use.\n`,
        ],
        { type: "text/plain" },
      ),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = "veltrio-recovery-code.txt";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  async function copyRecovery() {
    try {
      await navigator.clipboard.writeText(recoveryCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setFeedback({
        section: "recovery",
        ok: false,
        message: "Clipboard access is unavailable. Download the recovery code instead.",
      });
    }
  }
  return (
    <>
      <div className="admin-page-heading">
        <div>
          <h1>
            Make yourself at home<span className="text-[#a99bff]">.</span>
          </h1>
          <p>Your account, your security, and the little details that make this studio yours.</p>
        </div>
        <span className="status-badge published">
          <ShieldCheck size={11} /> Private workspace
        </span>
      </div>
      <div className="settings-grid">
        <div className="settings-main">
          <section className="vh-panel">
            <div className="panel-heading">
              <h2 className="flex items-center gap-2">
                <UserRound size={15} className="text-zinc-500" /> Your profile
              </h2>
            </div>
            <form onSubmit={(event) => submit(event, "profile")}>
              <div className="settings-section-body">
                <div className="profile-summary">
                  <span className="user-avatar">AM</span>
                  <div>
                    <strong>{profile.name}</strong>
                    <small>Workspace owner · Full access</small>
                  </div>
                </div>
                <div className="field-grid">
                  <div>
                    <label htmlFor="display-name" className="vh-label">
                      Display name
                    </label>
                    <input
                      id="display-name"
                      name="name"
                      defaultValue={profile.name}
                      className="vh-field"
                      required
                      minLength={2}
                      maxLength={100}
                    />
                  </div>
                  <div>
                    <label htmlFor="profile-email" className="vh-label">
                      Admin email
                    </label>
                    <input id="profile-email" type="email" value={profile.email} className="vh-field" readOnly />
                    <p className="field-help">The fixed admin account. No social login or sign-ups.</p>
                  </div>
                </div>
                <div className="field-grid">
                  <div>
                    <label htmlFor="creator-display-name" className="vh-label">
                      Creator name
                    </label>
                    <input
                      id="creator-display-name"
                      name="creatorDisplayName"
                      defaultValue={profile.creatorDisplayName}
                      className="vh-field"
                      required
                      minLength={2}
                      maxLength={160}
                    />
                    <p className="field-help">Shown on your public creator profile.</p>
                  </div>
                  <div>
                    <label htmlFor="creator-bio" className="vh-label">
                      Creator biography
                    </label>
                    <textarea
                      id="creator-bio"
                      name="creatorBio"
                      defaultValue={profile.creatorBio}
                      className="vh-field"
                      rows={3}
                      required
                      minLength={10}
                      maxLength={1000}
                    />
                  </div>
                </div>
                <label className="check-row">
                  <input type="checkbox" name="introEnabled" defaultChecked={profile.introEnabled} />
                  <span>
                    Show the VELTRIO opening animation in this browser.
                    <br />
                    <span className="text-zinc-600">
                      Plays once per browser session. Respects reduced-motion preferences.
                    </span>
                  </span>
                </label>
                {message("profile")}
              </div>
              <div className="settings-section-footer">
                <button className="vh-button small" disabled={Boolean(busy)}>
                  {busy === "profile" ? <LoaderCircle size={13} className="animate-spin" /> : <Check size={13} />} Save
                  preferences
                </button>
              </div>
            </form>
          </section>
          <section className="vh-panel scroll-mt-8" id="password">
            <div className="panel-heading">
              <h2 className="flex items-center gap-2">
                <LockKeyhole size={15} className="text-zinc-500" /> Change password
              </h2>
              <span className="text-[9px] text-zinc-600">PASSWORD & SECURITY</span>
            </div>
            <form onSubmit={(event) => submit(event, "password")}>
              <div className="settings-section-body">
                {profile.mustChangePassword && (
                  <div className="form-message !bg-[#2c251a] !border-[#4a3b25] !text-[#cfb690]">
                    <KeyRound size={15} className="shrink-0" /> Replace your temporary password before using the studio.
                  </div>
                )}
                <PasswordField name="currentPassword" label="Current password" />
                <div className="field-grid">
                  <PasswordField name="newPassword" label="New password" placeholder="At least 12 characters" isNew />
                  <PasswordField
                    name="confirmPassword"
                    label="Confirm new password"
                    placeholder="Enter it again"
                    isNew
                  />
                </div>
                <p className="field-help !-mt-2">
                  Use a unique password of 12–128 characters. A long passphrase is a good choice. Changing it signs out
                  all previous sessions.
                </p>
                {message("password")}
              </div>
              <div className="settings-section-footer">
                <button className="vh-button small" disabled={Boolean(busy)}>
                  {busy === "password" ? (
                    <LoaderCircle size={13} className="animate-spin" />
                  ) : (
                    <LockKeyhole size={13} />
                  )}{" "}
                  Update password
                </button>
              </div>
            </form>
          </section>
          <section className="vh-panel">
            <div className="panel-heading">
              <h2 className="flex items-center gap-2">
                <KeyRound size={15} className="text-zinc-500" /> Account recovery
              </h2>
            </div>
            <form onSubmit={(event) => submit(event, "recovery")}>
              <div className="settings-section-body">
                <p className="text-xs leading-6 text-zinc-500">
                  Forgotten passwords are reset with a private recovery code—not Google, social sign-in, or an email
                  service. Generate a code and save it in your password manager.
                </p>
                <PasswordField name="currentPassword" label="Confirm your current password" />
                {message("recovery")}
                {recoveryCode && (
                  <div className="space-y-3">
                    <p className="text-[10px] font-semibold text-[#c8b17e]">
                      Shown once. Generating a new code invalidates the old one.
                    </p>
                    <div className="recovery-code">{recoveryCode}</div>
                    <div className="flex gap-2">
                      <button type="button" onClick={copyRecovery} className="vh-button secondary small">
                        {copied ? <Check size={12} /> : <Copy size={12} />}
                        {copied ? "Copied" : "Copy code"}
                      </button>
                      <button type="button" onClick={downloadRecovery} className="vh-button secondary small">
                        <Download size={12} /> Download safely
                      </button>
                    </div>
                  </div>
                )}
              </div>
              <div className="settings-section-footer">
                <button className="vh-button secondary small" disabled={Boolean(busy)}>
                  {busy === "recovery" ? <LoaderCircle size={13} className="animate-spin" /> : <KeyRound size={13} />}{" "}
                  Generate recovery code
                </button>
              </div>
            </form>
          </section>
          <section className="vh-panel">
            <div className="panel-heading">
              <h2 className="flex items-center gap-2">
                <Monitor size={15} className="text-zinc-500" /> Active sessions
              </h2>
              <span className="status-badge">{sessionCount} active</span>
            </div>
            <form onSubmit={(event) => submit(event, "sessions")}>
              <div className="settings-section-body">
                <p className="text-xs leading-6 text-zinc-500">
                  Sessions expire after 12 hours. Sign out every other session if you used a shared device or don&apos;t
                  recognize an active login.
                </p>
                <PasswordField name="currentPassword" label="Confirm your current password" />
                {message("sessions")}
              </div>
              <div className="settings-section-footer">
                <button className="vh-button secondary small" disabled={Boolean(busy)}>
                  {busy === "sessions" ? <LoaderCircle size={13} className="animate-spin" /> : <LogOut size={13} />}{" "}
                  Sign out other sessions
                </button>
              </div>
            </form>
          </section>
        </div>
        <aside>
          <section className="vh-panel settings-note">
            <div className="flex items-center justify-between">
              <BrandMark className="h-12 w-12" />
              <Sparkles size={18} className="text-[#a99bff]" />
            </div>
            <h3>A little opening magic.</h3>
            <p>A folded V. A flash of light. Your original VELTRIO identity, brought to life before the first frame.</p>
            <button
              className="vh-button secondary small mt-5 w-full"
              onClick={() => window.dispatchEvent(new Event("veltrio:replay-intro"))}
            >
              <Play size={12} /> Replay brand intro
            </button>
          </section>
          <StoragePanel
            title={streaming ? "Legacy file storage" : "Direct upload storage"}
            used={storage}
            quota={quota}
            note={
              streaming
                ? "New videos stream through VELTRIO and do not use this disk. This meter is only for thumbnails and older local files."
                : "Videos live in the server's UPLOAD_DIR, not on Telegram or TeraBox. Mount a persistent disk and back it up before a production launch. Local files do not survive an ephemeral hosting reset."
            }
          />
          <section className="vh-panel settings-note mt-5">
            <ShieldCheck size={21} className="text-[#89b89b]" />
            <h3>Only you hold the keys.</h3>
            <p>
              No public sign-up. No OAuth. Salted password hashes, expiring sessions, and rate-limited login attempts
              protect your workspace.
            </p>
          </section>
          <section className="vh-panel settings-note mt-5">
            <span className={`status-badge ${adsConfigured ? "published" : "draft"}`}>
              {adsConfigured ? "Pre-roll path configured" : "Not configured"}
            </span>
            <h3>Advertising, when you&apos;re ready.</h3>
            <p>
              Configure a licensed, first-party video creative to play before videos. This is not an ad network or a
              revenue guarantee.
            </p>
            <Link
              href="/adsense-setup"
              target="_blank"
              className="mt-4 inline-flex items-center gap-2 text-[10px] text-[#9f96ff]"
            >
              View setup instructions <ArrowUpRight size={12} />
            </Link>
          </section>
        </aside>
      </div>
    </>
  );
}
