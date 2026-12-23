import { WaitingObject } from "@/components/objects/spark-object";
import { IdeaLine } from "@/components/posts/spark-words";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { CharacterCount } from "@/components/ui/character-count";
import { BoltIcon, WarningIcon } from "@/components/ui/icons";
import type { CurrentUser } from "@/lib/api/types";
import { kindInfo } from "@/lib/kinds";
import { limits } from "@/lib/limits";
import type { SparkInProgress } from "./use-composer";
import { WrittenSpark } from "./written-spark";

/** A second button here stands on the panel, not on the page. */
const onPanel = "@feed:bg-wall";

type DraftPanelProps = { viewer: CurrentUser; spark: SparkInProgress };

/** The spark as it will stand, from an idea with nothing under it to words that can be changed in place. */
export function DraftPanel({ viewer, spark }: DraftPanelProps) {
  const { kind, byIdea, started, drafting, draftedFrom, setAside } = spark;
  const waiting = drafting === "waiting";
  const idea = waiting || !started ? spark.idea.trim() : draftedFrom;
  return (
    <>
      <header className="flex min-w-0 items-center gap-2.75">
        <Avatar name={viewer.displayName} src={viewer.avatarUrl} size={[46, 50]} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-name font-bold">{viewer.displayName}</p>
          <p className="text-small/[1.35] text-soft">{kindInfo(kind).label}, draft</p>
        </div>
        {byIdea && started && drafting === "idle" && !spark.writing && (
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={spark.draftIt}
            disabled={!spark.idea.trim()}
            className={onPanel}
          >
            {draftedFrom ? "Draft it again" : "Draft it"}
          </Button>
        )}
      </header>
      {byIdea && idea && <IdeaLine prompt={idea} className="mt-2.5" />}
      {waiting ? (
        <>
          <WaitingObject kind={kind} className="mt-3" />
          <Writing spark={spark} />
        </>
      ) : started || !byIdea ? (
        <>
          <WrittenSpark viewer={viewer} spark={spark} />
          <Standing spark={spark} />
        </>
      ) : (
        drafting === "idle" && <Asking spark={spark} />
      )}
      {(drafting === "failed" || drafting === "limited") && <Failed spark={spark} />}
      {setAside && !waiting && (
        <p className="mt-2 text-small text-soft">
          What you wrote is set aside.{" "}
          <button
            type="button"
            onClick={() => spark.dispatch({ type: "bring-back" })}
            className="h-touch font-bold text-blue"
          >
            Bring it back
          </button>
        </p>
      )}
    </>
  );
}

/** Before there's a draft: the two ways on from an idea. */
function Asking({ spark: { idea, draftIt, writeYourself } }: { spark: SparkInProgress }) {
  return (
    <>
      {!idea.trim() && <p className="mt-2.5 text-idea text-soft">One sentence is enough.</p>}
      <div className="mt-4 flex flex-wrap gap-2.5">
        <Button type="button" onClick={draftIt} disabled={!idea.trim()} className="@feed:disabled:bg-wall">
          Draft it
        </Button>
        <Button type="button" variant="secondary" onClick={writeYourself} className={onPanel}>
          Write it yourself
        </Button>
      </div>
    </>
  );
}

/** What there is to know under a spark: what's on its way, whose words they are, what went wrong. */
function Standing({ spark }: { spark: SparkInProgress }) {
  const { poured, picture, draftedFrom, body } = spark;
  if (poured !== null) return <Writing spark={spark} />;
  return (
    <>
      {picture.busy && <Busy>{picture.busy === "painting" ? "Painting your picture…" : "Uploading…"}</Busy>}
      {draftedFrom && (
        <p className="mt-1.75 flex gap-1.5 text-small/[1.42] text-soft">
          <BoltIcon className="mt-0.75 size-3.75 text-blue" />
          Drafted with AI. You can change any word.
        </p>
      )}
      {picture.error && (
        <p role="alert" className="mt-2 text-small text-like">
          {picture.error}
        </p>
      )}
      <CharacterCount
        length={body.length}
        max={limits.postBodyMax}
        showFrom={limits.postBodyMax * 0.9}
        className="mt-2 block"
      />
    </>
  );
}

function Writing({ spark: { kind } }: { spark: SparkInProgress }) {
  return (
    <Busy>
      <BoltIcon className="size-5 text-blue" />
      Writing your {kindInfo(kind).label.toLowerCase()}…
    </Busy>
  );
}

function Busy({ children }: { children: React.ReactNode }) {
  return (
    <p role="status" className="mt-3.5 flex items-center gap-2 text-base font-semibold">
      {children}
    </p>
  );
}

/** The draft didn't come. Neither the idea nor any words go with it. */
function Failed({ spark: { drafting, started, draftIt, writeYourself } }: { spark: SparkInProgress }) {
  const limited = drafting === "limited";
  return (
    <div className="pt-4">
      <p role="alert" className="flex gap-2.25 text-lead/[1.46]">
        <WarningIcon className="mt-0.5 size-5.5 stroke-[2.2] text-like" />
        {limited
          ? "That’s a lot of drafts. Try again in a while."
          : `The draft didn’t come through. Your ${started ? "words are" : "idea is"} still here.`}
      </p>
      <div className="mt-4 flex flex-wrap gap-2.5 empty:hidden">
        {!limited && (
          <Button type="button" onClick={draftIt}>
            Try again
          </Button>
        )}
        {!started && (
          <Button type="button" variant="secondary" onClick={writeYourself} className={onPanel}>
            Write it yourself
          </Button>
        )}
      </div>
    </div>
  );
}
