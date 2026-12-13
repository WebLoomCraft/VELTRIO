import RequestForm from "@/components/RequestForm";
export const metadata = { title: "Content removal" };
export default function DmcaPage() {
  return (
    <div className="site-container max-w-[860px] py-14">
      <span className="eyebrow text-[#9b8cff]">RESPECT COMES FIRST</span>
      <h1 className="mt-4 text-4xl">Content removal.</h1>
      <p className="my-6 text-sm leading-7 text-zinc-500">
        Report a copyright, privacy or consent concern. Include the specific video URL, your contact information, a
        description of the work or issue, and your authority to request removal. Your submission is stored privately for
        administrator review.
      </p>
      <RequestForm removal />
    </div>
  );
}
