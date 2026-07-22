import { verifyFirebaseToken, type VerifiedFirebaseUser } from "../auth/firebaseIdentity";
import type { Env } from "../env";
import { errorResponse, jsonResponse } from "../responses";
import {
  addAdminDocument,
  deleteAdminDocument,
  getAdminDocument,
  listAdminCollection,
  setAdminDocument,
  type AdminRecord
} from "../admin/adminStore";

function token(request: Request) {
  const value = request.headers.get("authorization") ?? "";
  return value.startsWith("Bearer ") ? value.slice(7).trim() : "";
}

async function optionalUser(request: Request, env: Env) {
  const value = token(request);
  if (!value) return null;
  try { return await verifyFirebaseToken(env, value); } catch { return null; }
}

async function requiredUser(request: Request, env: Env): Promise<VerifiedFirebaseUser | Response> {
  const value = token(request);
  if (!value) return errorResponse("missing_authorization", "Sign in to use community actions.", 401);
  try { return await verifyFirebaseToken(env, value); }
  catch { return errorResponse("invalid_authorization", "Your session is invalid. Sign in again.", 401); }
}

function slugify(value: string) {
  return value.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 100) || crypto.randomUUID();
}

function cleanText(value: unknown, label: string, max: number) {
  const text = String(value ?? "").trim();
  if (!text || text.length > max) throw new Error(`${label} is required and must be at most ${max} characters.`);
  return text;
}

function cleanPost(row: AdminRecord) {
  return {
    id: row.id, slug: row.slug, title: row.title, body: row.body, coverImageUrl: row.coverImageUrl ?? null,
    status: row.status, publishedAt: row.publishedAt ?? null, upvotes: Number(row.upvotes ?? 0),
    downvotes: Number(row.downvotes ?? 0), commentCount: Number(row.commentCount ?? 0),
    createdAt: row.createdAt ?? row.createTime, updatedAt: row.updatedAt ?? row.updateTime
  };
}

async function publishedPosts(env: Env) {
  return (await listAdminCollection(env, "communityPosts", 500))
    .filter((row) => row.status === "published")
    .sort((a, b) => Date.parse(String(b.publishedAt ?? b.updatedAt ?? b.createTime ?? 0)) - Date.parse(String(a.publishedAt ?? a.updatedAt ?? a.createTime ?? 0)))
    .map(cleanPost);
}

async function postBySlug(env: Env, slug: string) {
  return (await publishedPosts(env)).find((post) => post.slug === slug) ?? null;
}

async function withUserState(env: Env, post: ReturnType<typeof cleanPost>, user: VerifiedFirebaseUser | null) {
  if (!user) return { ...post, myVote: 0, saved: false };
  const [vote, saved] = await Promise.all([
    getAdminDocument(env, `communityPosts/${post.id}/votes/${user.uid}`),
    getAdminDocument(env, `communityPosts/${post.id}/saves/${user.uid}`)
  ]);
  return { ...post, myVote: Number(vote?.value ?? 0), saved: Boolean(saved) };
}

async function comments(env: Env, postId: string) {
  return (await listAdminCollection(env, `communityPosts/${postId}/comments`, 500))
    .sort((a, b) => Date.parse(String(a.createdAt ?? a.createTime ?? 0)) - Date.parse(String(b.createdAt ?? b.createTime ?? 0)))
    .map((comment) => ({ id: comment.id, userId: comment.userId, authorName: comment.authorName ?? "Member", body: comment.body, createdAt: comment.createdAt ?? comment.createTime }));
}

export async function routeCommunityRequest(request: Request, env: Env): Promise<Response> {
  const parts = new URL(request.url).pathname.split("/").filter(Boolean);
  const user = await optionalUser(request, env);
  try {
    if (request.method === "GET" && parts.length === 3) return jsonResponse(await Promise.all((await publishedPosts(env)).map((post) => withUserState(env, post, user))));

    if (request.method === "GET" && parts[2] === "posts" && parts[3]) {
      const post = await postBySlug(env, decodeURIComponent(parts[3]));
      if (!post) return errorResponse("not_found", "Community post not found.", 404);
      return jsonResponse({ post: await withUserState(env, post, user), comments: await comments(env, post.id) });
    }

    if (parts[2] === "posts" && parts[3] && parts[4] === "vote" && request.method === "POST") {
      const auth = await requiredUser(request, env); if (auth instanceof Response) return auth;
      const input = await request.json() as { value?: unknown }; const value = Number(input.value);
      if (![ -1, 0, 1 ].includes(value)) return errorResponse("validation_error", "Vote must be -1, 0, or 1.", 400);
      const post = await getAdminDocument(env, `communityPosts/${parts[3]}`); if (!post || post.status !== "published") return errorResponse("not_found", "Community post not found.", 404);
      const previous = await getAdminDocument(env, `communityPosts/${parts[3]}/votes/${auth.uid}`);
      const previousValue = Number(previous?.value ?? 0);
      const nextPost = { ...post, upvotes: Math.max(0, Number(post.upvotes ?? 0) + (value === 1 ? 1 : 0) - (previousValue === 1 ? 1 : 0)), downvotes: Math.max(0, Number(post.downvotes ?? 0) + (value === -1 ? 1 : 0) - (previousValue === -1 ? 1 : 0)), updatedAt: new Date().toISOString() };
      await setAdminDocument(env, `communityPosts/${parts[3]}`, nextPost);
      if (value === 0) await setAdminDocument(env, `communityPosts/${parts[3]}/votes/${auth.uid}`, { value: 0, updatedAt: new Date().toISOString() });
      else await setAdminDocument(env, `communityPosts/${parts[3]}/votes/${auth.uid}`, { value, updatedAt: new Date().toISOString() });
      return jsonResponse({ myVote: value, upvotes: nextPost.upvotes, downvotes: nextPost.downvotes });
    }

    if (parts[2] === "posts" && parts[3] && parts[4] === "save" && request.method === "POST") {
      const auth = await requiredUser(request, env); if (auth instanceof Response) return auth;
      const input = await request.json() as { saved?: unknown }; if (typeof input.saved !== "boolean") return errorResponse("validation_error", "saved must be a boolean.", 400);
      const post = await getAdminDocument(env, `communityPosts/${parts[3]}`); if (!post || post.status !== "published") return errorResponse("not_found", "Community post not found.", 404);
      const path = `communityPosts/${parts[3]}/saves/${auth.uid}`;
      if (input.saved) await setAdminDocument(env, path, { createdAt: new Date().toISOString() });
      else await deleteAdminDocument(env, path);
      return jsonResponse({ saved: input.saved });
    }

    if (parts[2] === "posts" && parts[3] && parts[4] === "comments" && request.method === "POST") {
      const auth = await requiredUser(request, env); if (auth instanceof Response) return auth;
      const body = cleanText((await request.json() as { body?: unknown }).body, "Comment", 2000);
      const post = await getAdminDocument(env, `communityPosts/${parts[3]}`); if (!post || post.status !== "published") return errorResponse("not_found", "Community post not found.", 404);
      const comment = await addAdminDocument(env, `communityPosts/${parts[3]}/comments`, { userId: auth.uid, authorName: auth.name ?? auth.email ?? "Member", body, createdAt: new Date().toISOString() });
      await setAdminDocument(env, `communityPosts/${parts[3]}`, { ...post, commentCount: Number(post.commentCount ?? 0) + 1, updatedAt: new Date().toISOString() });
      return jsonResponse({ id: comment.id, userId: auth.uid, authorName: auth.name ?? auth.email ?? "Member", body, createdAt: comment.createdAt });
    }

    if (parts[2] === "flags" && request.method === "POST") {
      const auth = await requiredUser(request, env); if (auth instanceof Response) return auth;
      const input = await request.json() as { targetType?: unknown; postId?: unknown; commentId?: unknown; reason?: unknown };
      if (input.targetType !== "post" && input.targetType !== "comment") return errorResponse("validation_error", "Choose a valid flag target.", 400);
      const postId = cleanText(input.postId, "Post", 120); const reason = input.reason ? String(input.reason).trim().slice(0, 500) : undefined;
      const flag = await addAdminDocument(env, "communityFlags", { targetType: input.targetType, postId, commentId: input.commentId ? String(input.commentId) : undefined, reporterUid: auth.uid, reason, status: "open", createdAt: new Date().toISOString() });
      return jsonResponse(flag, { status: 201 });
    }
  } catch (error) {
    if (error instanceof Error) return errorResponse("validation_error", error.message, 400);
  }
  return errorResponse("not_found", "Community route not found.", 404);
}
