// Mirrors the API's JSON: camelCase, enums as names, ISO dates.

export type SparkKind =
  | "regular"
  | "movieScript"
  | "bookPlot"
  | "artwork"
  | "fashion"
  | "photography"
  | "haiku"
  | "quote"
  | "joke"
  | "aphorism";

export type UserSummary = {
  id: number;
  username: string;
  displayName: string;
  avatarUrl: string | null;
};

export type CurrentUser = {
  id: number;
  username: string;
  displayName: string;
  email: string;
  avatarUrl: string | null;
};

export type Post = {
  id: number;
  kind: SparkKind;
  body: string;
  imageUrl: string | null;
  aiPrompt: string | null;
  createdAt: string;
  editedAt: string | null;
  /** Never followed by a guest, or by themself. */
  author: UserSummary & { followedByMe: boolean };
  likeCount: number;
  commentCount: number;
  likedByMe: boolean;
  /** The first faces of whoever liked it, latest first. */
  likers: UserSummary[];
  /** The end of its talk, oldest first, replies included. */
  lastComments: CommentPreview[];
};

/** Pushed live (PostChanged) to whoever has the spark on screen, after a like or a comment comes, goes or changes. */
export type PostChange = Pick<Post, "likeCount" | "commentCount" | "likers" | "lastComments"> & { postId: number };

/** Pushed live (PostTyping) while someone writes a comment on a spark that's on screen. */
export type PostTyping = { postId: number; member: UserSummary };

export type CommentPreview = { id: number; body: string; author: UserSummary };

export type Comment = {
  id: number;
  postId: number;
  parentCommentId: number | null;
  body: string;
  createdAt: string;
  editedAt: string | null;
  author: UserSummary;
  likeCount: number;
  replyCount: number;
  likedByMe: boolean;
};

/** A comment in its writer's list, with the spark it's on. */
export type ProfileComment = Comment & { post: SharedSpark };

export type LikeState = { liked: boolean; likeCount: number };

/** A page of a list ordered by id; pass nextCursor back as `cursor`. */
export type CursorPage<T> = { items: T[]; nextCursor: number | null };

/** A page of a list with an opaque cursor (activity, the inbox). */
export type OpaquePage<T> = { items: T[]; nextCursor: string | null };

export type Profile = {
  id: number;
  username: string;
  displayName: string;
  bio: string | null;
  avatarUrl: string | null;
  joinedAt: string;
  postCount: number;
  likesReceived: number;
  /** Comments and replies the member wrote. */
  commentCount: number;
  /** The member's sparks that have a picture. */
  pictureCount: number;
  /** The picture of their most liked spark that has one, for the top of the page. */
  coverUrl: string | null;
  followerCount: number;
  followingCount: number;
  /** Whether the viewer follows them; always false for guests and on your own profile. */
  followedByMe: boolean;
  /** Whether they follow the viewer. */
  followsMe: boolean;
};

/** The viewer's follow of a member, after a follow or unfollow. */
export type FollowState = { following: boolean; followerCount: number };

/** A member in a list of people: followers, following, and who to follow. */
export type Member = UserSummary & {
  bio: string | null;
  /** Whether the viewer follows them; always false for guests. */
  followedByMe: boolean;
};

export type ActivityKind = "postLike" | "commentLike" | "comment" | "reply" | "follow";

/**
 * Something others did to the member's sparks or comments, or to the member.
 * Likes on one thing come as one item, and so do a day's new followers.
 */
export type ActivityItem = {
  kind: ActivityKind;
  /** When the latest of it happened. */
  at: string;
  /** Who did it, latest first, up to three. */
  actors: UserSummary[];
  /** How many did it: one for a comment or reply, every liker for a like, a day's new followers for a follow. */
  count: number;
  /** Null for a follow. */
  postId: number | null;
  /** That spark, to show beside it. */
  post: SharedSpark | null;
  commentId: number | null;
  /** The start of what was liked or said; null for a follow. */
  excerpt: string | null;
  unread: boolean;
};

export type ActivityFilter = "likes" | "comments" | "replies" | "follows";

/** Pushed live (ActivityReceived) when someone likes or answers the member's spark or comment, or follows them. */
export type ActivityNotice = {
  kind: ActivityKind;
  actor: UserSummary;
  postId: number | null;
  commentId: number | null;
  excerpt: string | null;
};

export type Message = {
  id: number;
  conversationId: number;
  senderId: number;
  /** Empty when the message only shares a spark. */
  body: string;
  /** The spark the message shares. An empty body with none means the spark was deleted. */
  sharedPost: SharedSpark | null;
  createdAt: string;
  readAt: string | null;
};

export type SharedSpark = {
  id: number;
  kind: SparkKind;
  body: string;
  imageUrl: string | null;
  author: UserSummary;
  createdAt: string;
};

/** Pushed live when the other participant reads the member's messages up to a point. */
export type MessagesReadEvent = {
  conversationId: number;
  readerId: number;
  upToMessageId: number;
  readAt: string;
};

export type TypingEvent = { conversationId: number; userId: number };

/** Whether a member is online; also pushed live (PresenceChanged) when it changes. */
export type Presence = { userId: number; online: boolean; lastSeenAt: string | null };

/** GET /presence/around: members who are around, online first. */
export type MemberPresence = { user: UserSummary; online: boolean; lastSeenAt: string | null };

export type Conversation = {
  id: number;
  with: UserSummary;
  lastMessage: Message | null;
  unreadCount: number;
  lastMessageAt: string;
};

export type UploadedImage = { key: string; url: string };

export type Draft = { body: string; imagePrompt: string | null };

export type UnreadCount = { count: number };

/** GET /search/counts: how many of each a search finds. */
export type SearchCounts = { sparks: number; members: number };

/** GET /auth/username-available: whether a sign-up could take this name. */
export type UsernameAvailability = { username: string; available: boolean };
