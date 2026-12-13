import Link from "next/link";
import { ArrowLeft, CircleAlert, Film, ShieldCheck } from "lucide-react";
import { getPrerollPath } from "@/lib/video-ad";
export const metadata = { title: "Advertising setup" };
export default function AdvertisingSetup() {
  const configured = Boolean(getPrerollPath());
  return (
    <div className="site-container max-w-[950px] py-12">
      <Link href="/" className="inline-flex items-center gap-2 text-xs text-zinc-500">
        <ArrowLeft size={13} /> Back to home
      </Link>
      <div className="browse-heading">
        <span className="eyebrow text-[#9b8cff]">GROW AT YOUR OWN PACE</span>
        <h1 className="mt-3">Advertising, thoughtfully.</h1>
        <p>Display placements are off. An optional sponsor clip can play before the video.</p>
      </div>
      <div className="vh-panel p-7">
        <span className={`status-badge ${configured ? "published" : "draft"}`}>
          {configured ? "Pre-roll path configured" : "No pre-roll configured"}
        </span>
        <h2 className="mt-5 text-2xl">Set up a first-party pre-roll.</h2>
        <ol className="mt-5 list-inside list-decimal space-y-4 text-xs leading-7 text-zinc-400">
          <li>Obtain a sponsor video you have the rights to use, in MP4 or WebM format.</li>
          <li>
            Deploy the file under the site&apos;s public folder, such as <code>public/sponsors/promo.mp4</code>.
          </li>
          <li>
            Set <code>VIDEO_PREROLL_PATH=/sponsors/promo.mp4</code> in your hosting environment and redeploy.
          </li>
          <li>
            Test the clip on desktop and mobile. The player labels it, offers a skip button after five seconds, and
            falls back to the requested video if the clip fails.
          </li>
        </ol>
        <div className="mt-6 rounded-lg border border-zinc-800 bg-black/25 p-5 text-xs leading-6 text-zinc-400">
          <p>
            Leave the variable blank for no advertisement. This is a single directly supplied creative, not a network or
            campaign system. It does not track ad impressions, target viewers, count clicks or generate revenue on its
            own.
          </p>
        </div>
      </div>
      <div className="mt-6 grid gap-5 sm:grid-cols-2">
        <div className="vh-panel p-6">
          <Film size={22} className="text-[#a99bff]" />
          <h3 className="my-3 text-xl">Video ads need video infrastructure.</h3>
          <p className="text-xs leading-6 text-zinc-500">
            AdSense display units cannot be used as video pre-roll. Automated demand needs a video ad provider and a
            compliant integration, with any required consent.
          </p>
        </div>
        <div className="vh-panel p-6">
          <CircleAlert size={22} className="text-[#d5b77e]" />
          <h3 className="my-3 text-xl">No guarantees or shortcuts.</h3>
          <p className="text-xs leading-6 text-zinc-500">
            Ads may be blocked by browsers or extensions. Server-side ad insertion can reduce dependence on ad scripts,
            but cannot guarantee delivery or replace consent and provider policies.
          </p>
        </div>
      </div>
      <div className="mt-6 flex gap-2 text-xs leading-6 text-zinc-500">
        <ShieldCheck size={16} className="shrink-0" /> No ad-network scripts or display slots are loaded by this site.
      </div>
    </div>
  );
}
