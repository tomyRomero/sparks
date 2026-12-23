import { ComposeLink } from "@/components/compose/compose-link";
import { WhosAround } from "@/components/shell/whos-around";
import { Avatar } from "@/components/ui/avatar";
import type { CurrentUser } from "@/lib/api/types";
import { firstName } from "@/lib/text";

/** Where a member starts: a new idea, and who's around. */
export function StartRow({ viewer }: { viewer: CurrentUser }) {
  return (
    <div className="wide:grid wide:min-h-18.5 wide:grid-cols-[minmax(0,1fr)_minmax(300px,var(--spacing-side))] wide:items-center">
      <h1 className="sr-only">Home</h1>
      <ComposeLink className="mr-6 hidden h-18.5 items-center gap-3.5 rounded-full bg-room pr-4.5 pl-3.5 text-intro text-soft wide:flex">
        <Avatar name={viewer.displayName} src={viewer.avatarUrl} size={46} />
        What&rsquo;s the idea, {firstName(viewer.displayName)}?
      </ComposeLink>
      <WhosAround viewer={viewer} />
    </div>
  );
}
