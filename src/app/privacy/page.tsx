import Link from "next/link";
import CookieChoices from "@/components/CookieChoices";
export const metadata = { title: "Privacy" };
export default function PrivacyPage() {
  return (
    <article className="site-container max-w-[860px] py-14">
      <span className="eyebrow text-[#9b8cff]">THE DETAILS MATTER</span>
      <h1 className="mt-4 text-4xl font-medium">Privacy, in plain language.</h1>
      <p className="mt-3 text-xs text-zinc-600">VELTRIO · Updated {new Date().getFullYear()}</p>
      <div className="mt-9 space-y-7 text-sm leading-7 text-zinc-400">
        <section>
          <h2 className="mb-2 text-xl text-white">What we store</h2>
          <p>
            VELTRIO stores videos, titles, thumbnails and descriptions submitted by the publisher. Comments and
            content-removal requests may include the name, email address and message you provide. Public comments
            display your chosen name and comment, not your email.
          </p>
        </section>
        <section>
          <h2 className="mb-2 text-xl text-white">Account security</h2>
          <p>
            The private administrator account uses a salted password hash and expiring session cookies. User accounts
            use Neon Auth (Better Auth); Neon processes account details and session information.
          </p>
        </section>
        <section>
          <h2 className="mb-2 text-xl text-white">Cookies and your browser</h2>
          <p>
            Essential cookies support sessions and help avoid repeated view and like counts. With your permission,
            first-party analytics cookies measure public page visits and video playback. We store a hashed random
            browser identifier, page paths without query strings, and playback events; we do not store IP addresses or
            search queries in these analytics records. You can change your choice below. Intro preferences stay in this
            browser. When you are signed in, My List and playback position are stored with your account. Uploaded files
            use the configured storage provider.
          </p>
          <CookieChoices />
        </section>
        <section>
          <h2 className="mb-2 text-xl text-white">Advertising</h2>
          <p>
            If configured by the publisher, a first-party sponsor video may play before the requested video. This basic
            pre-roll does not use an advertising network, set ad-targeting cookies, or record ad impressions. Ads are
            not shown in the administrator workspace.
          </p>
        </section>
        <section>
          <h2 className="mb-2 text-xl text-white">Your choices</h2>
          <p>
            Do not post private information in comments. To request access, correction, or removal of information you
            supplied, use our{" "}
            <Link href="/contact" className="text-[#9f96ff] underline">
              contact form
            </Link>
            . For copyright or non-consensual content concerns, use{" "}
            <Link href="/dmca" className="text-[#9f96ff] underline">
              content removal
            </Link>
            . Records are retained as needed to operate the service and address requests.
          </p>
        </section>
      </div>
    </article>
  );
}
