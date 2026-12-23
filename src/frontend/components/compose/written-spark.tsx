"use client";

import { useEffect, useRef, useState } from "react";
import { SparkObject, WaitingObject } from "@/components/objects/spark-object";
import { Button } from "@/components/ui/button";
import { CloseIcon } from "@/components/ui/icons";
import { Writable } from "@/components/ui/writable";
import type { CurrentUser } from "@/lib/api/types";
import type { SparkText } from "@/lib/spark-text";
import { cn } from "@/lib/utils";
import { fieldsOn, noteField, storyField, titleField } from "./draft-fields";
import type { SparkInProgress } from "./use-composer";

type WrittenSparkProps = { viewer: CurrentUser; spark: SparkInProgress };

/** A spark as it will stand, with its words written where they are. */
export function WrittenSpark({ viewer, spark }: WrittenSparkProps) {
  const { kind, words, image, picture, poured, dispatch } = spark;
  const write = (next: Partial<SparkText>) => dispatch({ type: "write", words: next });
  const place = useRef<HTMLDivElement>(null);
  const [writing, setWriting] = useState(false);
  // A thing picks its colours by its words, which shouldn't flicker while they're typed.
  const look = useSettled(spark.body, writing);

  // Whoever pressed "Write it yourself" goes on writing, now that the button is gone.
  useEffect(() => {
    if (document.activeElement === document.body) place.current?.querySelector<HTMLElement>("[role=textbox]")?.focus();
  }, []);

  const thing = kind !== "regular" || image !== null || picture.busy !== null;
  return (
    <div ref={place} onFocus={() => setWriting(true)} onBlur={() => setWriting(false)}>
      {kind === "regular" && (
        <Writable
          {...noteField(words, write)}
          className="mt-2.5 min-h-30 text-note text-pretty wrap-anywhere before:text-soft @feed:pr-9"
        />
      )}
      {thing && (
        <div className="relative mt-3">
          {picture.busy ? (
            <WaitingObject kind={kind === "regular" ? "photography" : kind} />
          ) : (
            <Thing
              key={kind}
              spark={{ kind, body: look, imageUrl: image?.url ?? null, author: viewer }}
              fields={poured === null ? fieldsOn(kind, words, write) : undefined}
            />
          )}
          {image && !picture.busy && (
            <Button
              type="button"
              variant="secondary"
              size="icon"
              aria-label="Remove the picture"
              data-unsent=""
              onClick={() => dispatch({ type: "picture", image: null })}
              className="absolute -top-3 -right-2 size-touch bg-wall shadow-menu md:-right-3"
            >
              <CloseIcon />
            </Button>
          )}
        </div>
      )}
      <Caption spark={spark} write={write} />
    </div>
  );
}

/** A value as it was when the writing began, until it stops. */
function useSettled<T>(value: T, writing: boolean): T {
  const [settled, setSettled] = useState(value);
  if (!writing && settled !== value) setSettled(value);
  return writing ? settled : value;
}

type ThingProps = Pick<React.ComponentProps<typeof SparkObject>, "spark" | "fields">;

function Thing({ spark, fields }: ThingProps) {
  const [turned, setTurned] = useState(false);
  return (
    <>
      <SparkObject spark={spark} size="draft" turned={turned} fields={fields} eager />
      {fields?.punchline && (
        <button type="button" onClick={() => setTurned(!turned)} className="mt-1 h-touch text-control text-blue">
          {turned ? "Back to the setup" : "Turn it over to write the punchline"}
        </button>
      )}
    </>
  );
}

type CaptionProps = { spark: SparkInProgress; write: (words: Partial<SparkText>) => void };

/** The words under the thing: whatever it doesn't carry itself. */
function Caption({ spark: { kind, words, poured }, write }: CaptionProps) {
  const story = storyField(kind, words, write);
  if (!story) return null;
  const style = "text-body text-soft text-pretty wrap-anywhere whitespace-pre-wrap";
  const named = kind !== "movieScript" && kind !== "bookPlot";
  if (poured !== null) {
    return (
      <p className={cn("mt-1.5", style)}>
        {named && words.title && <b className="font-bold text-ink">{words.title}. </b>}
        {poured}
        <Caret />
      </p>
    );
  }
  return (
    <div className="mt-1.5">
      {named && <Writable {...titleField(words, write)} className={cn(style, "font-bold text-ink before:text-soft")} />}
      <Writable {...story} className={style} />
    </div>
  );
}

function Caret() {
  return <span aria-hidden className="ml-0.5 inline-block h-[1.05em] w-[2.5px] rounded-xs bg-blue align-[-0.16em]" />;
}
