import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowDown, ArrowUp, Bookmark, MessageCircle, Share2 } from "lucide-react";
import { apiGet, apiPost } from "../lib/apiClient";
import { useAuth } from "../auth/AuthProvider";

type Post = { id: string; slug: string; title: string; body: string; coverImageUrl?: string | null; publishedAt?: string | null; upvotes: number; downvotes: number; commentCount: number; myVote: number; saved: boolean };

function date(value?: string | null) { return value ? new Intl.DateTimeFormat("en-IN", { dateStyle: "medium" }).format(new Date(value)) : ""; }

export function CommunityPage() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [error, setError] = useState("");
  useEffect(() => { apiGet<Post[]>("/v1/community/posts").then(setPosts).catch((reason) => setError(reason instanceof Error ? reason.message : "Community could not load.")); }, []);
  return <main className="min-h-dvh bg-background px-4 py-12 text-foreground sm:px-8"><div className="mx-auto max-w-5xl"><Link to="/" className="text-sm font-semibold text-primary">← Centralee</Link><header className="mt-12 max-w-2xl"><p className="text-xs font-bold uppercase tracking-[.18em] text-primary">Community</p><h1 className="mt-3 text-4xl font-bold tracking-[-.04em] sm:text-6xl">Ideas, updates, and useful signals.</h1><p className="mt-5 text-base leading-7 text-muted-foreground">Published by the Centralee team. Join the conversation when something sparks a thought.</p></header>{error && <p className="mt-8 rounded-lg border border-destructive/30 p-4 text-sm text-destructive">{error}</p>}<section className="mt-12 grid gap-6 md:grid-cols-2">{posts.map((post) => <PostCard key={post.id} post={post} />)}{!posts.length && !error && <p className="text-sm text-muted-foreground">No community posts yet.</p>}</section></div></main>;
}

function PostCard({ post }: { post: Post }) {
  return <article className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">{post.coverImageUrl && <img src={post.coverImageUrl} alt="" className="aspect-[2/1] w-full object-cover" />}<div className="p-6"><p className="text-xs font-semibold text-muted-foreground">{date(post.publishedAt)}</p><Link to={`/community/${post.slug}`}><h2 className="mt-2 text-2xl font-bold tracking-[-.03em] hover:text-primary">{post.title}</h2></Link><p className="mt-3 line-clamp-3 text-sm leading-6 text-muted-foreground">{post.body}</p><div className="mt-6 flex items-center gap-4 text-xs text-muted-foreground"><span className="inline-flex items-center gap-1"><ArrowUp className="size-4" />{post.upvotes}</span><span className="inline-flex items-center gap-1"><MessageCircle className="size-4" />{post.commentCount}</span><span className="ml-auto">Read post →</span></div></div></article>;
}

export function CommunityPostPage() {
  const navigate = useNavigate(); const { isAuthenticated } = useAuth();
  const slug = window.location.pathname.split("/").filter(Boolean).at(-1) ?? "";
  const [data, setData] = useState<{ post: Post; comments: Array<{ id: string; authorName: string; body: string; createdAt?: string }> } | null>(null);
  const [comment, setComment] = useState(""); const [error, setError] = useState("");
  const load = () => apiGet<typeof data>(`/v1/community/posts/${encodeURIComponent(slug)}`).then(setData).catch((reason) => setError(reason instanceof Error ? reason.message : "Post could not load."));
  useEffect(() => { void load(); }, [slug]);
  function requireAuth() { if (!isAuthenticated) { navigate(`/login?next=${encodeURIComponent(window.location.pathname)}`); return false; } return true; }
  async function vote(value: -1 | 0 | 1) { if (!requireAuth() || !data) return; const result = await apiPost<{ myVote: number; upvotes: number; downvotes: number }>(`/v1/community/posts/${data.post.id}/vote`, { value }); setData({ ...data, post: { ...data.post, ...result } }); }
  async function save() { if (!requireAuth() || !data) return; const saved = !data.post.saved; await apiPost(`/v1/community/posts/${data.post.id}/save`, { saved }); setData({ ...data, post: { ...data.post, saved } }); }
  async function submitComment() { if (!requireAuth() || !data || !comment.trim()) return; const next = await apiPost<{ id: string; authorName: string; body: string; createdAt?: string }>(`/v1/community/posts/${data.post.id}/comments`, { body: comment }); setComment(""); setData({ ...data, comments: [...data.comments, next], post: { ...data.post, commentCount: data.post.commentCount + 1 } }); }
  async function share() { if (navigator.share) await navigator.share({ title: post.title, url: window.location.href }); else await navigator.clipboard.writeText(window.location.href); }
  if (error) return <main className="grid min-h-dvh place-items-center p-6 text-sm text-destructive">{error}</main>;
  if (!data) return <main className="grid min-h-dvh place-items-center p-6 text-sm text-muted-foreground">Loading community post…</main>;
  const { post, comments } = data;
  return <main className="min-h-dvh bg-background px-4 py-12 text-foreground sm:px-8"><article className="mx-auto max-w-3xl"><Link to="/community" className="text-sm font-semibold text-primary">← Community</Link>{post.coverImageUrl && <img src={post.coverImageUrl} alt="" className="mt-10 aspect-[2/1] w-full rounded-2xl object-cover" />}<p className="mt-10 text-xs font-semibold text-muted-foreground">{date(post.publishedAt)}</p><h1 className="mt-3 text-4xl font-bold tracking-[-.04em] sm:text-6xl">{post.title}</h1><p className="mt-8 whitespace-pre-wrap text-base leading-8 text-foreground/80">{post.body}</p><div className="mt-10 flex flex-wrap items-center gap-2 border-y border-border py-4"><button onClick={() => vote(post.myVote === 1 ? 0 : 1)} className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm ${post.myVote === 1 ? "bg-primary text-primary-foreground" : "bg-muted"}`}><ArrowUp className="size-4" />{post.upvotes}</button><button onClick={() => vote(post.myVote === -1 ? 0 : -1)} className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm ${post.myVote === -1 ? "bg-primary text-primary-foreground" : "bg-muted"}`}><ArrowDown className="size-4" />{post.downvotes}</button><button onClick={save} className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm ${post.saved ? "bg-primary text-primary-foreground" : "bg-muted"}`}><Bookmark className="size-4" />{post.saved ? "Saved" : "Save"}</button><button onClick={share} className="inline-flex items-center gap-2 rounded-lg bg-muted px-3 py-2 text-sm"><Share2 className="size-4" />Share</button></div><section className="mt-12"><h2 className="text-2xl font-bold">Comments ({post.commentCount})</h2><div className="mt-6 space-y-5">{comments.map((item) => <div key={item.id} className="rounded-xl border border-border p-4"><p className="text-sm font-semibold">{item.authorName}</p><p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-muted-foreground">{item.body}</p></div>)}</div><div className="mt-8"><textarea value={comment} onChange={(event) => setComment(event.target.value)} placeholder={isAuthenticated ? "Add a comment" : "Sign in to join the conversation"} className="min-h-28 w-full rounded-xl border border-border bg-background p-4 text-sm" onFocus={requireAuth} /><button onClick={submitComment} className="mt-3 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">Post comment</button></div></section></article></main>;
}
