"use client";

import { useEffect, useRef, useState } from "react";
import { apiEvents } from "@/lib/api/client";
import { ApiError, errorMessage } from "@/lib/api/problem";
import type { Draft, SparkKind } from "@/lib/api/types";
import { showError } from "@/lib/show-error";

/** `refused`: the same idea would be refused again. */
type Drafting = "idle" | "writing" | "failed" | "refused";

/** One at a time: a new request, or `stop`, drops the one on its way. */
export function useDrafting(onDraft: (from: string, draft: Draft) => void) {
  const [state, setState] = useState<Drafting>("idle");
  const [written, setWritten] = useState("");
  const [refusal, setRefusal] = useState("");
  const asked = useRef<AbortController>(null);
  useEffect(() => () => asked.current?.abort(), []);

  function stop() {
    asked.current?.abort();
    asked.current = null;
    setState("idle");
    setWritten("");
  }

  async function draft(kind: SparkKind, idea: string) {
    const prompt = idea.trim();
    if (!prompt) return;
    stop();
    const current = new AbortController();
    asked.current = current;
    setState("writing");
    try {
      const request = { method: "POST", json: { kind, prompt }, signal: current.signal };
      for await (const draft of apiEvents<Draft & { finished: boolean }>("/ai/drafts", request)) {
        if (asked.current !== current) return;
        setWritten(draft.body);
        if (!draft.finished) continue;
        setState("idle");
        onDraft(prompt, draft);
        return;
      }
      throw new Error("The draft broke off.");
    } catch (error) {
      if (asked.current !== current) return;
      if (error instanceof ApiError && error.status === 401) showError(error);
      // The AI declined it, or there are no more drafts for now.
      const refused = error instanceof ApiError && (error.status === 422 || error.status === 429);
      if (refused) setRefusal(errorMessage(error));
      setState(refused ? "refused" : "failed");
      setWritten("");
    }
  }

  return { state, written, refusal, draft, stop };
}
