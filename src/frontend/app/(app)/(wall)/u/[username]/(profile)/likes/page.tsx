import { PageTop } from "@/components/ui/page-top";
import { SmallSparks } from "@/components/wall/small-sparks";
import { WallEmpty } from "@/components/wall/wall-empty";
import type { CursorPage, Post } from "@/lib/api/types";
import { getProfileList } from "@/lib/profiles";
import { queryKeys } from "@/lib/queries/keys";
import { firstName } from "@/lib/text";

export default async function LikesPage({ params }: PageProps<"/u/[username]/likes">) {
  const { profile, path, first, own } = await getProfileList<CursorPage<Post>>((await params).username, "liked");

  return (
    <>
      <PageTop />
      <SmallSparks
        initial={first}
        path={path}
        queryKey={queryKeys.profilePosts(profile.username, "liked")}
        under="maker"
        empty={
          <WallEmpty
            line={
              own ? "You haven’t liked a spark yet." : `${firstName(profile.displayName)} hasn’t liked a spark yet.`
            }
          />
        }
      />
    </>
  );
}
