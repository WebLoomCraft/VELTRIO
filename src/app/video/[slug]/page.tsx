import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, Flag, Eye, CalendarDays } from "lucide-react";
import { formatViews } from "@/lib/data";
import { getSiteBase } from "@/lib/site-url";
import { getCommentsForVideo, getPublicVideo, getPublicVideos } from "@/lib/video-store";
import { selectRelatedVideos } from "@/lib/related-videos";
import { getCreatorProfileForVideo } from "@/lib/creator-store";
import WatchNext from "@/components/WatchNext";
import VideoPlayer from "@/components/VideoPlayer";
import MuxPlaybackGate from "@/components/MuxPlaybackGate";
import VideoActions from "@/components/VideoActions";
import { Clock3, Sparkles } from "lucide-react";

import { getPrerollPath } from "@/lib/video-ad";
import { BrandMark } from "@/components/Brand";
import CommentForm from "./CommentForm";
import ReportForm from "@/components/ReportForm";

export const dynamic = "force-dynamic";
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const video = await getPublicVideo((await params).slug);
  if (!video) return { title: "Video not found" };
  return {
    metadataBase: new URL(await getSiteBase()),
    title: video.title,
    description: video.description.slice(0, 180),
    openGraph: {
      type: "video.other",
      title: video.title,
      description: video.description.slice(0, 180),
      images: [video.muxPlaybackId ? `${await getSiteBase()}/api/mux/thumb/${video.slug}` : video.thumbnail],
    },
  };
}
export default async function VideoPage({ params }: { params: Promise<{ slug: string }> }) {
  const video = await getPublicVideo((await params).slug);
  if (!video) notFound();
  const [sameCategory, comments, profile] = await Promise.all([
    getPublicVideos({ category: video.categorySlug, limit: 7 }),
    getCommentsForVideo(video.slug),
    getCreatorProfileForVideo(video.id),
  ]);
  const categoryMatches = selectRelatedVideos(sameCategory, [], video.id);
  const recent = categoryMatches.length < 6 ? await getPublicVideos({ limit: 7 }) : [];
  const related = selectRelatedVideos(categoryMatches, recent, video.id);
  return (
    <div className="site-container watch-page pb-14">
      <Link href="/browse" className="watch-back">
        <ArrowLeft size={15} /> Back to explore
      </Link>
      <div className="watch-layout">
        <div className="watch-main">
          <MuxPlaybackGate key={video.slug} video={video} prerollPath={getPrerollPath()} />
          <div className="watch-heading">
            <div>
              <Link href={`/category/${video.categorySlug}`} className="section-kicker">
                {video.category}
              </Link>
              <h1>{video.title}</h1>
              <div className="watch-meta">
                <span>
                  <Eye size={14} /> {formatViews(video.views)} views
                </span>
                <span>
                  <CalendarDays size={14} />{" "}
                  {new Date(video.publishedAt).toLocaleDateString("en", {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  })}
                </span>
                <span>{video.duration}</span>
              </div>
            </div>
            <div className="watch-actions">
              <VideoActions video={video} />
            </div>
          </div>
          <section className="watch-about vh-panel" id="about">
            <div className="watch-creator">
              <BrandMark className="h-10 w-10" />
              <div>
                {profile ? (
                  <Link href={`/creator/${profile.slug}`} className="watch-creator-name">
                    {profile.displayName}
                  </Link>
                ) : (
                  <span className="watch-creator-name">{video.creator || "VELTRIO"}</span>
                )}
                <p>Published on VELTRIO</p>
              </div>
            </div>
            <div className="watch-description is-open">
              <h2>About this story</h2>
              <p className="whitespace-pre-wrap">{video.description || "Enjoy this story on VELTRIO."}</p>
            </div>
            <div className="watch-report">
              <Link href="/dmca">
                <Flag size={12} /> Copyright removal
              </Link>
              <ReportForm videoSlug={video.slug} />
            </div>
          </section>
          <section className="watch-comments">
            <div className="shelf-heading">
              <div>
                <span className="section-kicker">THE CONVERSATION</span>
                <h2>
                  Comments <span>{comments.length}</span>
                </h2>
              </div>
            </div>
            <CommentForm slug={video.slug} />
            <div className="mt-5 space-y-3">
              {!comments.length && (
                <p className="py-5 text-sm text-zinc-500">Be the first to share a thoughtful comment.</p>
              )}
              {comments.map((c) => (
                <div key={c.id} className="flex gap-3 rounded-lg border border-zinc-800 bg-zinc-900/50 p-4">
                  <span className="user-avatar">{c.name.slice(0, 2).toUpperCase()}</span>
                  <div>
                    <strong className="text-xs">{c.name}</strong>
                    <p className="mt-1 whitespace-pre-wrap text-xs leading-6 text-zinc-400">{c.body}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
        <WatchNext related={related} currentCategory={video.category} />
      </div>
    </div>
  );
}
