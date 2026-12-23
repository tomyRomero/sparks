import { PageTop } from "@/components/ui/page-top";
import { SmallSparks } from "@/components/wall/small-sparks";
import { WallEmpty } from "@/components/wall/wall-empty";
import type { CursorPage, Post } from "@/lib/api/types";
import { getProfileList } from "@/lib/profiles";
import { queryKeys } from "@/lib/queries/keys";
import { firstName } from "@/lib/text";

export default async function PicturesPage({ params }: PageProps<"/u/[username]/pictures">) {
  const { profile, path, first, own } = await getProfileList<CursorPage<Post>>(
    (await params).username,
    "posts?pictures=true",
  );

  return (
    <>
      <PageTop />
      <SmallSparks
        initial={first}
        path={path}
        queryKey={queryKeys.profilePosts(profile.username, "pictures")}
        under="answer"
        empty={
          <WallEmpty
            line={
              own ? "Your pictures will hang here." : `${firstName(profile.displayName)} hasn’t shared a picture yet.`
            }
          />
        }
      />
    </>
  );
}
