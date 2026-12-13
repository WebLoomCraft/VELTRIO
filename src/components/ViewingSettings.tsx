"use client";
import Link from "next/link";
import CookieChoices from "@/components/CookieChoices";
import { useTheme } from "@/components/ThemeProvider";
import { useLocalStorageValue, writeLocalStorage } from "@/lib/browser-storage";

export default function ViewingSettings() {
  const { preference, setPreference, saved } = useTheme();
  const storedSpeed = useLocalStorageValue("vh-playback-speed");
  const speed = storedSpeed && ["0.75", "1", "1.25", "1.5", "2"].includes(storedSpeed) ? storedSpeed : "1";
  const resume = useLocalStorageValue("vh-resume-enabled") !== "false";
  const intro = useLocalStorageValue("veltrio-intro-enabled") !== "false";
  return (
    <div className="space-y-6">
      <section className="vh-panel p-6">
        <h2 className="text-xl text-white">Appearance</h2>
        <p className="mt-2 text-sm text-zinc-400">Choose a theme for this browser, or follow your device settings.</p>
        <label className="mt-5 block text-sm">
          Theme
          <select
            className="theme-select mt-2 block w-full max-w-xs rounded border border-white/10 bg-black/30 p-3 text-white"
            value={preference}
            onChange={(e) => setPreference(e.target.value as "system" | "light" | "dark")}
          >
            <option value="system">Use device setting</option>
            <option value="light">Light</option>
            <option value="dark">Dark</option>
          </select>
        </label>
        {!saved && (
          <p role="status" className="mt-3 text-sm text-zinc-400">
            Your choice applies for this visit, but could not be saved in this browser.
          </p>
        )}
      </section>
      <section className="vh-panel p-6">
        <h2 className="text-xl text-white">Playback</h2>
        <p className="mt-2 text-sm text-zinc-400">These preferences are saved on this browser.</p>
        <label className="mt-5 block text-sm">
          Default playback speed
          <select
            className="mt-2 block w-full max-w-xs rounded border border-white/10 bg-black/30 p-3 text-white"
            value={speed}
            onChange={(e) => writeLocalStorage("vh-playback-speed", e.target.value)}
          >
            <option value="0.75">0.75×</option>
            <option value="1">Normal</option>
            <option value="1.25">1.25×</option>
            <option value="1.5">1.5×</option>
            <option value="2">2×</option>
          </select>
        </label>
        <label className="mt-5 flex items-center gap-3 text-sm">
          <input
            type="checkbox"
            checked={resume}
            onChange={(e) => writeLocalStorage("vh-resume-enabled", String(e.target.checked))}
          />{" "}
          Offer to resume videos
        </label>
        <label className="mt-5 flex items-center gap-3 text-sm">
          <input
            type="checkbox"
            checked={intro}
            onChange={(e) => writeLocalStorage("veltrio-intro-enabled", String(e.target.checked))}
          />{" "}
          Show the brand intro
        </label>
      </section>
      <section className="vh-panel p-6">
        <h2 className="text-xl text-white">Privacy</h2>
        <p className="mt-2 text-sm text-zinc-400">
          Choose whether to allow optional first-party analytics. Read our{" "}
          <Link href="/privacy" className="text-[#b9b2ff] underline">
            privacy policy
          </Link>{" "}
          for details.
        </p>
        <CookieChoices />
      </section>
      <section className="vh-panel p-6">
        <h2 className="text-xl text-white">Account</h2>
        <p className="mt-2 text-sm text-zinc-400">Manage your display name and password.</p>
        <Link href="/settings/account" className="vh-button secondary small mt-4">
          Account settings
        </Link>
      </section>
    </div>
  );
}
