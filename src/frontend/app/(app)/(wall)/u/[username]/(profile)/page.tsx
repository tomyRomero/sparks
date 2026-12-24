import { ComposeLink } from "@/components/compose/compose-link";
import { Button } from "@/components/ui/button";
import { PageTop } from "@/components/ui/page-top";
import { HungSparks } from "@/components/wall/hung-sparks";
import { WallEmpty } from "@/components/wall/wall-empty";
import type { CursorPage, Post } from "@/lib/api/types";
import { getProfileList } from "@/lib/profiles";
import { queryKeys } from "@/lib/queries/keys";
import { firstName } from "@/lib/text";

export default async function SparksPage({ params }: PageProps<"/u/[username]">) {
  const { profile, path, first, own } = await getProfileList<CursorPage<Post>>((await params).username, "posts");

  return (
    <>
      <PageTop />
      <HungSparks
        initial={first}
        path={path}
        queryKey={queryKeys.profilePosts(profile.username, "posts")}
        empty={
          own ? (
            <WallEmpty line="Your sparks will hang here." action={<NewSpark />} />
          ) : (
            <WallEmpty line={`${firstName(profile.displayName)} hasn’t shared a spark yet.`} />
          )
        }
      />
    </>
  );
}

function NewSpark() {
  return (
    <Button asChild className="wide:h-13.5 wide:px-7.5">
      <ComposeLink>New spark</ComposeLink>
    </Button>
  );
}
