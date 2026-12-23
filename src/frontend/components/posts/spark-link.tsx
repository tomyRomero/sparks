"use client";

import { IntentLink } from "@/components/ui/intent-link";
import type { Post } from "@/lib/api/types";

type SparkLinkProps = Omit<React.ComponentProps<typeof IntentLink>, "href"> & {
  post: Post;
  /** Opens it at its comments. */
  toTalk?: boolean;
};

/** The way to a spark from a list. */
export function SparkLink({ post, toTalk = false, ...props }: SparkLinkProps) {
  return <IntentLink {...props} href={`/p/${post.id}${toTalk ? "#comments" : ""}`} />;
}
