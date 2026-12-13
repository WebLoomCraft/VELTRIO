import Link from "next/link";
export const metadata = { title: "Content guidelines & terms" };
export default function TermsPage() {
  return (
    <article className="site-container max-w-[860px] py-14">
      <span className="eyebrow text-[#9b8cff]">A BETTER PLACE FOR STORIES</span>
      <h1 className="mt-4 text-4xl font-medium">A few ground rules.</h1>
      <div className="mt-9 space-y-7 text-sm leading-7 text-zinc-400">
        <section>
          <h2 className="mb-2 text-xl text-white">Respect the story.</h2>
          <p>
            VELTRIO is a library of videos directly uploaded by its administrator. Upload only content you own or have
            permission to publish. Keep records of licenses, permissions and any required consent. Featuring a video
            does not independently verify its rights.
          </p>
        </section>
        <section>
          <h2 className="mb-2 text-xl text-white">What does not belong here</h2>
          <p>
            Adult or pornographic material, leaked or non-consensual intimate content, exploitation, harassment,
            unlawful material and copyright infringement are prohibited. Videos must meet these guidelines before
            publication. Drafts are private, but the same content rules apply to uploads.
          </p>
        </section>
        <section>
          <h2 className="mb-2 text-xl text-white">Watching and downloading</h2>
          <p>
            You may watch available videos for personal use. A download button does not transfer ownership or grant
            permission to redistribute, sell or re-upload the publisher&apos;s work. Respect the rights of the publisher
            and any third-party rights holders.
          </p>
        </section>
        <section>
          <h2 className="mb-2 text-xl text-white">Comments and requests</h2>
          <p>
            Keep comments respectful and avoid sharing personal information. We may remove abusive, unlawful or spam
            content. Report copyright concerns and other removal requests through the{" "}
            <Link href="/dmca" className="text-[#9f96ff] underline">
              content removal form
            </Link>
            .
          </p>
        </section>
        <section>
          <h2 className="mb-2 text-xl text-white">Advertising and availability</h2>
          <p>
            Advertising may support the service. Do not generate invalid ad traffic or click your own ads. Content
            availability can change, and the service is provided as available. The publisher is responsible for
            configuring storage, backups, consent requirements and any applicable local legal notices before launch.
          </p>
        </section>
      </div>
    </article>
  );
}
