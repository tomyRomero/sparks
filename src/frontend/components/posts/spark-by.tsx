import { Byline } from "@/components/profile/byline";
import { LocalTime } from "@/components/ui/local-time";
import type { Post } from "@/lib/api/types";
import { kindInfo } from "@/lib/kinds";

type SparkByProps = Omit<React.ComponentProps<typeof Byline>, "author" | "line"> & { post: Post };

/** Whose spark it is, what kind, and how old. */
export function SparkBy({ post: { author, kind, createdAt, editedAt }, ...props }: SparkByProps) {
  return (
    <Byline
      author={author}
      line={
        <>
          {kindInfo(kind).label}, <LocalTime at={createdAt} format="spoken" />
          {editedAt && ", edited"}
        </>
      }
      {...props}
    />
  );
}
