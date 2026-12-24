import { SparkObject, WaitingObject } from "@/components/objects/spark-object";
import { IdeaLine } from "@/components/posts/spark-words";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { CharacterCount } from "@/components/ui/character-count";
import { BoltIcon, WarningIcon } from "@/components/ui/icons";
import type { CurrentUser } from "@/lib/api/types";
import { kindInfo } from "@/lib/kinds";
import { limits } from "@/lib/limits";
import { isCaptioned, isTitled, splitSpark } from "@/lib/spark-text";
import { cn } from "@/lib/utils";
import type { SparkInProgress } from "./use-spark-in-progress";
import { WrittenSpark } from "./written-spark";

/** A secondary button here stands on the panel, not on the page. */
const onPanel = "@feed:bg-wall";
const busyStyle = "mt-3.5 flex items-center gap-2 text-base font-semibold";

type DraftPanelProps = { viewer: CurrentUser; spark: SparkInProgress };

export function DraftPanel({ viewer, spark }: DraftPanelProps) {
  const { kind, byIdea, started, drafting, writing, written, draftedFrom, setAside } = spark;
  const idea = writing || !started ? spark.idea.trim() : draftedFrom;
  return (
    <>
      <header className="flex min-w-0 items-center gap-2.75">
        <Avatar name={viewer.displayName} src={viewer.avatarUrl} size={[46, 50]} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-name font-bold">{viewer.displayName}</p>
          <p className="text-small/[1.35] text-soft">{kindInfo(kind).label}, draft</p>
        </div>
        {byIdea && started && drafting === "idle" && (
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
      {writing ? (
        <BeingWritten viewer={viewer} spark={spark} />
      ) : started || !byIdea ? (
        <>
          <WrittenSpark viewer={viewer} spark={spark} />
          <Standing spark={spark} />
        </>
      ) : (
        drafting === "idle" && <Asking spark={spark} />
      )}
      {/* Always here. A screen reader hears that it's writing, then all of it at once. */}
      <p role="status" className={writing ? busyStyle : "sr-only"}>
        {writing ? (
          <>
            <BoltIcon className="size-5 text-blue" />
            Writing your {kindInfo(kind).label.toLowerCase()}…
          </>
        ) : (
          written
        )}
      </p>
      {(drafting === "failed" || drafting === "refused") && <Failed spark={spark} />}
      {setAside && !writing && (
        <p className="mt-2 text-small text-soft">
          What you wrote is set aside.{" "}
          <button type="button" onClick={spark.bringBack} className="h-touch font-bold text-blue">
            Bring it back
          </button>
        </p>
      )}
    </>
  );
}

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

function BeingWritten({ viewer, spark: { kind, image, written } }: DraftPanelProps) {
  // The first line may be a title, which shows once it's whole. A haiku's gives it its sky.
  const early = !written.includes("\n") && (kind === "haiku" || "Title:".startsWith(written.slice(0, 6)));
  const body = early ? "" : written;
  const { title, text, punchline } = splitSpark(kind, body);
  const titled = isTitled(kind);
  const captioned = isCaptioned(kind);
  // Without a picture, the look of a captioned kind follows all of its words.
  const ready = image !== null || (titled ? title !== null && !captioned : body !== "");
  return (
    <>
      {ready ? (
        <SparkObject
          spark={{ kind, body, imageUrl: image?.url ?? null, author: viewer }}
          size="draft"
          turned={punchline !== null}
          eager
          className={cn("mt-3", !titled && "being-written")}
        />
      ) : (
        <WaitingObject kind={kind} className="mt-3" />
      )}
      {titled && body && (
        <p className="mt-1.5 being-written text-body text-pretty wrap-anywhere whitespace-pre-wrap text-soft">
          {captioned && title && <b className="font-bold text-ink">{title}. </b>}
          {text}
        </p>
      )}
    </>
  );
}

function Standing({ spark: { picture, draftedFrom, body } }: { spark: SparkInProgress }) {
  return (
    <>
      {picture.busy && (
        <p role="status" className={busyStyle}>
          {picture.busy === "painting" ? "Painting your picture…" : "Uploading…"}
        </p>
      )}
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
      <CharacterCount length={body.length} max={limits.postBodyMax} className="mt-2 block" />
    </>
  );
}

function Failed({ spark: { drafting, refusal, started, draftIt, writeYourself } }: { spark: SparkInProgress }) {
  const refused = drafting === "refused";
  return (
    <div className="pt-4">
      <p role="alert" className="flex gap-2.25 text-lead/[1.46]">
        <WarningIcon className="mt-0.5 size-5.5 stroke-[2.2] text-like" />
        {refused ? refusal : `The draft didn’t come through. Your ${started ? "words are" : "idea is"} still here.`}
      </p>
      <div className="mt-4 flex flex-wrap gap-2.5 empty:hidden">
        {!refused && (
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
