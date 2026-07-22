# Community Implementation Plan

## Goal

Create a Centralee community where only administrators publish posts. Anyone can read and share published posts. Signed-in users can upvote, downvote, save, comment on, and flag posts or comments for review.

## Scope

### Public community

- Public feed at `/community`.
- Public post page at `/community/:slug`.
- Published posts only.
- Native share link using the browser share API when available, with clipboard fallback.

### Signed-in actions

- Upvote or downvote a post; one active vote per user.
- Remove a vote.
- Save or unsave a post.
- Add comments; comments appear immediately.
- Flag a post or comment for administrator review.
- Send signed-out users to sign-in and return them to the original community URL afterwards.

### Administrator tools

- New **Community** item in the existing admin sidebar.
- Create, edit, publish, and unpublish posts.
- View drafts and published posts.
- Review flags and mark each one reviewed.
- Record administrator changes in the existing audit trail.

## Explicitly out of scope

- User-created posts.
- Rich-text editing, image upload, tags, categories, search, notifications, comment editing/deletion, and user blocking.
- Discussion moderation before publishing: comments are public immediately.

Posts use a plain-text body and may have an optional cover-image URL. This avoids adding a separate editor or upload workflow for the first release.

## Data model

Use Firestore. All authoritative timestamps and interaction totals are written by the Worker, never supplied by a browser.

```txt
communityPosts/{postId}
  slug: string
  title: string
  body: string
  coverImageUrl?: string
  status: "draft" | "published"
  publishedAt?: ISO timestamp
  upvotes: number
  downvotes: number
  commentCount: number
  createdAt: ISO timestamp
  updatedAt: ISO timestamp
  authorUid: string

communityPosts/{postId}/votes/{userId}
  value: -1 | 1
  updatedAt: ISO timestamp

communityPosts/{postId}/saves/{userId}
  createdAt: ISO timestamp

communityPosts/{postId}/comments/{commentId}
  userId: string
  authorName: string
  body: string
  createdAt: ISO timestamp

communityFlags/{flagId}
  targetType: "post" | "comment"
  postId: string
  commentId?: string
  reporterUid: string
  reason?: string
  status: "open" | "reviewed"
  createdAt: ISO timestamp
  reviewedAt?: ISO timestamp
  reviewedBy?: string
```

Vote changes must update the vote document and the post totals atomically, so simultaneous user activity cannot corrupt totals.

## API

### Community routes

Add `apps/worker/src/community/communityRoutes.ts`, wire it into `apps/worker/src/router.ts`, and reserve `/v1/community` in `packages/config/src/index.ts`.

| Method | Path | Auth | Behaviour |
| --- | --- | --- | --- |
| GET | `/v1/community/posts` | Optional | List published posts, newest first. Include the current user's vote/save state when authenticated. |
| GET | `/v1/community/posts/:slug` | Optional | Return one published post and its comments. Include the current user's vote/save state when authenticated. |
| POST | `/v1/community/posts/:id/vote` | Required | Body: `{ value: -1 \| 0 \| 1 }`. Set or remove the caller's vote atomically. |
| POST | `/v1/community/posts/:id/save` | Required | Body: `{ saved: boolean }`. Set or remove the caller's saved state. |
| POST | `/v1/community/posts/:id/comments` | Required | Body: `{ body: string }`. Create a visible comment and atomically increment `commentCount`. |
| POST | `/v1/community/flags` | Required | Body: post/comment target and optional reason. Create an open flag. |

### Admin routes

Extend `apps/worker/src/admin/adminRoutes.ts`.

| Method | Path | Behaviour |
| --- | --- | --- |
| GET | `/v1/admin/community/posts` | List drafts and published posts. |
| POST | `/v1/admin/community/posts` | Create a draft. |
| PATCH | `/v1/admin/community/posts/:id` | Edit a post or change its publication state. |
| GET | `/v1/admin/community/flags` | List open flags, newest first. |
| PATCH | `/v1/admin/community/flags/:id` | Mark a flag reviewed. |

All mutating endpoints validate body lengths, allowed status values, and ownership on the server. All admin mutations call `recordAdminAudit`.

## UI implementation

### `apps/web`

1. Add lazy-loaded `CommunityPage` and `CommunityPostPage`.
2. Register public routes before the authenticated `AppLayout` routes in `apps/web/src/routes/router.ts`.
3. Reuse `apiGet` and `apiPost` from `apps/web/src/lib/apiClient.ts` and the existing Firebase auth state.
4. Show disabled interaction controls to signed-out visitors; selecting one sends them to login with a return URL.
5. Keep the feed simple: post title, excerpt, date, cover image when supplied, vote totals, comment total, and share link.

### `apps/admin`

1. Add `community` to the `View` union and sidebar navigation in `apps/admin/src/App.tsx`.
2. Add a Community screen with post list, create/edit form, publish/unpublish button, and flag-review list.
3. Reuse `adminApi`, the existing page header, tables, status pills, and refresh behaviour.

### `apps/landing`

Add a **Community** link to the primary navigation in `apps/landing/src/App.tsx` that points to `https://app.centralee.com/community`.

## Delivery order

1. Build Worker storage helpers and community routes, including atomic vote/comment updates.
2. Build the public feed and post page against those routes.
3. Add the admin Community view and publishing/review controls.
4. Add the landing-page navigation link.
5. Run builds and perform the acceptance checks below.

## Low-cost-model handoff split

- **Backend agent:** Worker community routes, Firestore persistence, validation, and permission tests.
- **Web agent:** public Community feed/post pages and sign-in return flow.
- **Admin agent:** sidebar section, post editor, publication controls, and flag queue; also add the landing link.
- **Integration agent:** resolve route/type conflicts, run builds, and execute manual verification.

## Acceptance checks

- Anonymous visitors can browse and share published posts but cannot vote, save, comment, or flag.
- Signed-in users can cast one vote, change it, remove it, save/unsave, comment, and flag content.
- Comment submission appears immediately and increments its post total once.
- Unpublished posts never appear in public list or detail responses.
- Only the configured administrator can create, edit, publish, unpublish, or review flags.
- A vote race cannot make the post totals disagree with stored user votes.
- `npm run build` succeeds in `apps/worker`, `apps/web`, and `apps/admin`.
