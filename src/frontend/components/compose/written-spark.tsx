"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { SparkObject, WaitingObject } from "@/components/objects/spark-object";
import { Button } from "@/components/ui/button";
import { CloseIcon } from "@/components/ui/icons";
import { Writable } from "@/components/ui/writable";
import type { CurrentUser } from "@/lib/api/types";
import { limits } from "@/lib/limits";
import { isCaptioned, type SparkText } from "@/lib/spark-text";
import { cn } from "@/lib/utils";
import { fieldsOn, noteField, storyField, titleField } from "./draft-fields";
import type { SparkInProgress } from "./use-spark-in-progress";

type WrittenSparkProps = { viewer: CurrentUser; spark: SparkInProgress };

export function WrittenSpark({ viewer, spark }: WrittenSparkProps) {
  const { kind, words, image, picture, draftedFrom, dispatch } = spark;
  const write = (next: Partial<SparkText>) => dispatch({ type: "write", words: next });
  const place = useRef<HTMLDivElement>(null);
  const [writing, setWriting] = useState(false);
  // The look follows the words, and would flicker while they're typed.
  const look = useSettled(spark.body, writing);

  // Pressing "Write it yourself" removes the button. The focus goes to the words instead.
  const takeFocus = useEffectEvent(() => {
    if (draftedFrom === null && document.activeElement === document.body)
      place.current?.querySelector<HTMLElement>("[role=textbox]")?.focus();
  });
  useEffect(() => takeFocus(), []);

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
            <WrittenObject
              key={kind}
              spark={{
                kind,
                body: look,
                imageUrl: image?.url ?? null,
                imageDescription: image?.description,
                author: viewer,
              }}
              fields={fieldsOn(kind, words, write)}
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
      {image && !picture.busy && (
        <div className="mt-4.5">
          <span aria-hidden className="block text-fine/[1.46] text-soft">
            What the picture shows
          </span>
          <Writable
            label="What the picture shows"
            placeholder="For people who can’t see it."
            value={image.description}
            onChange={(next) =>
              dispatch({ type: "describe-picture", description: next.slice(0, limits.imageDescriptionMax) })
            }
            className="text-body text-pretty wrap-anywhere before:text-soft"
          />
        </div>
      )}
    </div>
  );
}

/** The value from before the writing began, until it stops. */
function useSettled<T>(value: T, writing: boolean): T {
  const [settled, setSettled] = useState(value);
  if (!writing && settled !== value) setSettled(value);
  return writing ? settled : value;
}

type WrittenObjectProps = Required<Pick<React.ComponentProps<typeof SparkObject>, "spark" | "fields">>;

function WrittenObject({ spark, fields }: WrittenObjectProps) {
  const [turned, setTurned] = useState(false);
  return (
    <>
      <SparkObject spark={spark} size="draft" turned={turned} fields={fields} eager />
      {fields.punchline && (
        <button type="button" onClick={() => setTurned(!turned)} className="mt-1 h-touch text-control text-blue">
          {turned ? "Back to the setup" : "Turn it over to write the punchline"}
        </button>
      )}
    </>
  );
}

type CaptionProps = { spark: SparkInProgress; write: (words: Partial<SparkText>) => void };

function Caption({ spark: { kind, words }, write }: CaptionProps) {
  const story = storyField(kind, words, write);
  if (!story) return null;
  const style = "text-body text-soft text-pretty wrap-anywhere whitespace-pre-wrap";
  return (
    <div className="mt-1.5">
      {isCaptioned(kind) && (
        <Writable {...titleField(words, write)} className={cn(style, "font-bold text-ink before:text-soft")} />
      )}
      <Writable {...story} className={style} />
    </div>
  );
}
