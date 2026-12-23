"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api/client";
import type { CurrentUser, Post } from "@/lib/api/types";
import { useDraftKept } from "@/lib/compose-draft";
import { showError } from "@/lib/show-error";
import { ComposeTools } from "./compose-tools";
import { composerFrame } from "./composer-frame";
import { DraftPanel } from "./draft-panel";
import { KindPicker } from "./kind-picker";
import { PaintField, PromptField } from "./prompt-field";
import { useComposer } from "./use-composer";
import { useFileDrop } from "./use-file-drop";

type ComposerProps = {
  viewer: CurrentUser;
  heading: React.ReactNode;
  onCancel: () => void;
  onPosted: (post: Post) => void;
};

/**
 * Makes a spark: its kind, then an idea for the AI to draft from or the
 * member's own words. It shows as it will stand, and is written there.
 */
export function Composer({ viewer, heading, onCancel, onPosted }: ComposerProps) {
  const spark = useComposer(viewer.id);
  const { byIdea, started, ready, writing, picture, dispatch } = spark;
  const kept = useDraftKept();
  const drop = useFileDrop(picture.upload);
  const [describing, setDescribing] = useState(false);
  const [posting, setPosting] = useState(false);
  const asking = byIdea || describing;

  async function post(event: React.FormEvent) {
    event.preventDefault();
    if (!ready || posting) return;
    setPosting(true);
    try {
      const { kind, body, draftedFrom, image } = spark;
      const posted = await api<Post>("/posts", {
        method: "POST",
        json: { kind, body, aiPrompt: draftedFrom ?? undefined, imageKey: image?.key },
      });
      spark.forget();
      onPosted(posted);
    } catch (error) {
      showError(error);
      setPosting(false);
    }
  }

  const postIt = (look: string) => (
    <Button type="submit" disabled={!ready} className={look}>
      {posting ? "Posting…" : "Post it"}
    </Button>
  );
  return (
    // The keys come up from the fields in it.
    // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
    <form
      onSubmit={post}
      onKeyDown={(event) => {
        if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) event.currentTarget.requestSubmit();
      }}
      aria-busy={posting}
      data-kept={kept || undefined}
      {...drop.handlers}
      className={composerFrame.form}
    >
      <header className={composerFrame.head}>
        <button
          type="button"
          onClick={spark.drafting === "waiting" ? spark.stopDrafting : onCancel}
          className="h-control justify-self-start pr-3.5 font-semibold text-soft hover:text-ink @feed:order-1 @feed:pr-0"
        >
          Cancel
        </button>
        {heading}
        {postIt("justify-self-end @feed:hidden")}
      </header>

      {/* What's being sent can't change under it. */}
      <div inert={posting} className="contents">
        <div className={asking ? undefined : "-mt-0.5 @feed:mt-0"}>
          {describing ? (
            <PaintField
              viewer={viewer}
              value={spark.imagePrompt}
              onChange={(imagePrompt) => dispatch({ type: "describe", imagePrompt })}
              onPaint={picture.paint}
              onClose={() => setDescribing(false)}
            />
          ) : (
            asking && (
              <PromptField
                viewer={viewer}
                label="What’s the idea?"
                value={spark.idea}
                onChange={(idea) => dispatch({ type: "think", idea })}
                onEnter={spark.draftIt}
              />
            )
          )}
          <KindPicker value={spark.kind} onChange={spark.pick} />
        </div>

        <section aria-label="Your spark" className={composerFrame.panel}>
          <div className="mx-auto w-full @feed:max-w-130">
            <DraftPanel viewer={viewer} spark={spark} />
          </div>
        </section>

        <div className="pb-7 @feed:pb-0">
          {(started || !byIdea) && !writing && (
            <ComposeTools
              onDraft={byIdea ? undefined : () => dispatch({ type: "use-ai", withAi: true })}
              onUpload={picture.upload}
              onPaint={() => setDescribing(true)}
              hasPicture={spark.image !== null}
              disabled={picture.busy !== null}
            />
          )}
          {started && !writing && (
            <p className="px-gutter pt-3 text-[14.5px] text-soft @feed:px-6.5">
              {kept ? "Saved in this browser." : "This browser can’t keep drafts, so post before you leave."}{" "}
              <button type="button" onClick={spark.startOver} className="h-touch font-bold text-blue">
                Start over
              </button>
            </p>
          )}
        </div>
      </div>

      <footer className="hidden items-center gap-4 px-6.5 pb-6.5 text-soft @feed:flex">
        {postIt("h-form px-7.5")}
        Everyone will see it.
      </footer>

      {drop.dragging && (
        <p
          aria-hidden
          className="pointer-events-none absolute inset-2 z-20 grid place-items-center rounded-ground border-3 border-dashed border-blue bg-wall/85 text-section"
        >
          Drop it to add the picture
        </p>
      )}
    </form>
  );
}
