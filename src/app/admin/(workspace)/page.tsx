import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, Plus, Film, Eye, HardDrive, FileVideo, Upload, KeyRound, Play } from "lucide-react";
import { getAdmin } from "@/lib/admin-auth";
import { getAdminVideos, getStorageUsage } from "@/lib/video-store";
import { STORAGE_QUOTA } from "@/lib/storage";
import { formatBytes } from "@/lib/admin-shared";
import { formatWatchTime, getPlatformAnalytics, getPageAnalytics } from "@/lib/analytics";
import { BrandMark } from "@/components/Brand";
import StoragePanel from "@/components/admin/StoragePanel";
import { isMuxEnabled } from "@/lib/mux-stream";
export const metadata = { title: "Studio overview" };
export default async function AdminOverview() {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login");
  const [videos, usage, analytics, traffic] = await Promise.all([
    getAdminVideos(),
    getStorageUsage(),
    getPlatformAnalytics(),
    getPageAnalytics(),
  ]);
  const published = videos.filter((v) => v.status === "published");
  const drafts = videos.filter((v) => v.status === "draft");
  const streaming = isMuxEnabled();
  const stats = [
    { title: "Total videos", value: videos.length, note: "Your growing collection", icon: Film },
    { title: "Published", value: published.length, note: "Live on your website", icon: Eye },
    { title: "Drafts", value: drafts.length, note: "Ready when you are", icon: FileVideo },
    {
      title: streaming ? "Legacy files" : "Storage used",
      value: formatBytes(usage.size),
      note: streaming ? "Local files only — streams are separate" : `Of ${formatBytes(STORAGE_QUOTA)} allocated`,
      icon: HardDrive,
    },
  ];
  return (
    <>
      <div className="admin-page-heading">
        <div>
          <h1>
            Your studio, at a glance<span className="text-[#a99bff]">.</span>
          </h1>
          <p>Good to see you, {admin.name}. Here&apos;s what&apos;s happening with your content.</p>
        </div>
        <Link href="/admin/upload" className="vh-button">
          <Plus size={16} /> Upload video
        </Link>
      </div>
      {admin.mustChangePassword && (
        <div className="admin-notice">
          <KeyRound size={16} className="shrink-0" />
          <span>You&apos;re using a temporary password. Make this workspace yours with a new one.</span>
          <Link href="/admin/settings#password">Change password →</Link>
        </div>
      )}
      <section className="admin-welcome">
        <div>
          <span className="eyebrow">THE NEXT CHAPTER IS YOURS</span>
          <h2>
            Big ideas deserve
            <br />a play button.
          </h2>
          <p>Upload a video, add the finishing touches, and share it with the world. All from right here.</p>
          <Link
            href="/admin/upload"
            className="mt-5 inline-flex items-center gap-2 text-[11px] font-semibold text-[#b9b2ff]"
          >
            Create your next upload <ArrowRight size={14} />
          </Link>
        </div>
        <BrandMark className="welcome-mark" />
      </section>
      <div className="admin-stats">
        {stats.map((item) => (
          <div key={item.title} className="stat-card">
            <div className="stat-card-top">
              <span>{item.title}</span>
              <item.icon />
            </div>
            <h3>{item.value}</h3>
            <p>{item.note}</p>
          </div>
        ))}
      </div>
      <section className="analytics-strip" aria-label="Audience analytics">
        <div>
          <span>Play sessions</span>
          <strong>{analytics.plays.toLocaleString()}</strong>
          <small>Actual playback starts</small>
        </div>
        <div>
          <span>Unique viewers</span>
          <strong>{analytics.uniqueViewers.toLocaleString()}</strong>
          <small>Anonymous browser sessions</small>
        </div>
        <div>
          <span>Watch time</span>
          <strong>{formatWatchTime(analytics.watchSeconds)}</strong>
          <small>Reported by the player</small>
        </div>
      </section>
      <section className="vh-panel mt-6">
        <div className="panel-heading">
          <h2>First-party traffic · last 30 days</h2>
        </div>
        <div className="p-5 text-sm text-zinc-400">
          <p>
            {traffic.views.toLocaleString()} page views · {traffic.visitors.toLocaleString()} anonymous visitors
          </p>
          <p className="mt-2 text-xs">
            Only visitors who allow analytics are counted. Query strings and IP addresses are not stored.
          </p>
          {traffic.pages.length > 0 && (
            <table className="admin-table mt-4">
              <thead>
                <tr>
                  <th>Page</th>
                  <th>Views</th>
                </tr>
              </thead>
              <tbody>
                {traffic.pages.map((page) => (
                  <tr key={page.path}>
                    <td>{page.path}</td>
                    <td>{page.views.toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>
      <div className="admin-columns">
        <section className="vh-panel">
          <div className="panel-heading">
            <h2>Recent uploads</h2>
            <Link href="/admin/videos">
              View library <ArrowRight size={12} />
            </Link>
          </div>
          {videos.length ? (
            <div className="table-scroll">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Video</th>
                    <th>Visibility</th>
                    <th>Added</th>
                  </tr>
                </thead>
                <tbody>
                  {videos.slice(0, 5).map((video) => (
                    <tr key={video.id}>
                      <td>
                        <Link className="table-title" href={`/admin/videos?edit=${video.id}`}>
                          <img src={video.thumbnail} alt="" />
                          <div>
                            <strong>{video.title}</strong>
                            <small>
                              {video.duration} · {formatBytes(video.fileSize)}
                            </small>
                          </div>
                        </Link>
                      </td>
                      <td>
                        <span className={`status-badge ${video.status}`}>
                          {video.status === "published" ? "Published" : "Draft"}
                        </span>
                      </td>
                      <td>{new Date(video.createdAt).toLocaleDateString("en", { month: "short", day: "numeric" })}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="empty-state">
              <div className="empty-icon">
                <Film size={27} />
              </div>
              <h3>Every library starts with one.</h3>
              <p>Your uploads will appear here. Start with a story you can&apos;t wait to share.</p>
              <Link href="/admin/upload" className="vh-button secondary small">
                <Plus size={14} /> Upload your first video
              </Link>
            </div>
          )}
        </section>
        <aside>
          <section className="vh-panel">
            <div className="panel-heading">
              <h2>From idea to audience</h2>
              <Play size={13} className="text-[#2ad9d0]" />
            </div>
            <ol className="steps-list">
              {(streaming
                ? [
                    { name: "Upload your video", text: "MP4 or MOV, up to 2 GB. The upload can pause and resume." },
                    { name: "Add the details", text: "Title and category, while adaptive playback is prepared." },
                    { name: "Hit publish", text: "The story plays on every device from the library." },
                  ]
                : [
                    { name: "Upload your video", text: "MP4 or WebM. Straight from your device." },
                    { name: "Make it yours", text: "Add a title, thumbnail and category." },
                    { name: "Hit publish", text: "Your story goes live on VELTRIO." },
                  ]
              ).map((step, index) => (
                <li key={step.name}>
                  <span className="step-number">{index + 1}</span>
                  <div>
                    <strong>{step.name}</strong>
                    <p>{step.text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </section>
          <StoragePanel
            title={streaming ? "Legacy files" : "Your storage"}
            used={usage.size}
            quota={STORAGE_QUOTA}
            note={
              streaming
                ? "Streaming videos are delivered separately. This meter tracks older local files and thumbnails."
                : "Usage includes your configured storage provider. Keep database and media backups."
            }
          />
        </aside>
      </div>
      <div className="mt-6 flex items-center gap-2 text-[10px] text-zinc-600">
        <Upload size={13} /> Only your direct uploads appear in the public library. Drafts stay private.
      </div>
    </>
  );
}
