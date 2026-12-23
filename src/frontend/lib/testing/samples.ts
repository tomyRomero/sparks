import type { Comment, CurrentUser, Member, Post, Profile, UserSummary } from "@/lib/api/types";

const createdAt = "2026-09-30T12:00:00Z";

export const mira: UserSummary = { id: 1, username: "mira_vale", displayName: "Mira Vale", avatarUrl: null };
export const theo: UserSummary = { id: 2, username: "theo_lark", displayName: "Theo Lark", avatarUrl: null };

/** Who's signed in. */
export const sampleViewer: CurrentUser = {
  id: 9,
  username: "ada_moss",
  displayName: "Ada Moss",
  avatarUrl: null,
  email: "ada@sparks.test",
};

type PostChanges = Partial<Omit<Post, "author">> & { author?: UserSummary & Partial<Post["author"]> };

export function samplePost({ author = mira, ...changes }: PostChanges = {}): Post {
  return {
    id: 7,
    kind: "regular",
    body: "The tide keeps its own diary.",
    imageUrl: null,
    aiPrompt: null,
    createdAt,
    editedAt: null,
    author: { followedByMe: false, ...author },
    likeCount: 3,
    commentCount: 2,
    likedByMe: false,
    likers: [],
    lastComments: [],
    ...changes,
  };
}

export function sampleComment(changes: Partial<Comment> = {}): Comment {
  return {
    id: 40,
    postId: 7,
    parentCommentId: null,
    body: "Mine only keeps receipts.",
    createdAt,
    editedAt: null,
    author: theo,
    likeCount: 0,
    replyCount: 0,
    likedByMe: false,
    ...changes,
  };
}

export function sampleMember(changes: Partial<Member> = {}): Member {
  return { ...theo, bio: null, followedByMe: false, ...changes };
}

export function sampleProfile(changes: Partial<Profile> = {}): Profile {
  return {
    ...sampleMember(),
    joinedAt: createdAt,
    postCount: 4,
    likesReceived: 9,
    commentCount: 1,
    pictureCount: 0,
    coverUrl: null,
    followerCount: 10,
    followingCount: 5,
    followsMe: false,
    ...changes,
  };
}

/** A paged list as the query cache holds it, with everything on its first page. */
export function pages<T>(...items: T[]) {
  return { pages: [{ items, nextCursor: null }], pageParams: [null] };
}
