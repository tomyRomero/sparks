import { PageTop } from "@/components/ui/page-top";
import { WallComments } from "@/components/wall/wall-comments";
import { WallEmpty } from "@/components/wall/wall-empty";
import type { CursorPage, ProfileComment } from "@/lib/api/types";
import { getProfileList } from "@/lib/profiles";
import { queryKeys } from "@/lib/queries/keys";
import { firstName } from "@/lib/text";

export default async function CommentsPage({ params }: PageProps<"/u/[username]/comments">) {
  const { profile, path, first, own } = await getProfileList<CursorPage<ProfileComment>>(
    (await params).username,
    "comments",
  );

  return (
    <>
      <PageTop />
      <WallComments
        initial={first}
        path={path}
        queryKey={queryKeys.profileComments(profile.username)}
        empty={
          <WallEmpty
            line={own ? "You haven’t commented yet." : `${firstName(profile.displayName)} hasn’t commented yet.`}
          />
        }
      />
    </>
  );
}
