"use client";

import { useEffect, useRef, useState } from "react";
import { api } from "@/lib/api/client";
import { ApiError } from "@/lib/api/problem";
import type { Draft, SparkKind } from "@/lib/api/types";
import { showError } from "@/lib/show-error";

/** `limited`: more drafts than the API gives anyone in an hour. */
type Drafting = "idle" | "waiting" | "failed" | "limited";

/** Asks the AI for a draft, one at a time: a new one, or `stop`, drops the one on its way. */
export function useDrafting(onDraft: (from: string, draft: Draft) => void) {
  const [state, setState] = useState<Drafting>("idle");
  const asked = useRef<AbortController>(null);
  useEffect(() => () => asked.current?.abort(), []);

  function stop() {
    asked.current?.abort();
    asked.current = null;
    setState("idle");
  }

  async function draft(kind: SparkKind, idea: string) {
    const prompt = idea.trim();
    if (!prompt) return;
    asked.current?.abort();
    const current = new AbortController();
    asked.current = current;
    setState("waiting");
    try {
      const result = await api<Draft>("/ai/drafts", {
        method: "POST",
        json: { kind, prompt },
        signal: current.signal,
      });
      if (asked.current !== current) return;
      setState("idle");
      onDraft(prompt, result);
    } catch (error) {
      if (asked.current !== current) return;
      if (error instanceof ApiError && error.status === 401) showError(error);
      setState(error instanceof ApiError && error.status === 429 ? "limited" : "failed");
    }
  }

  return { state, draft, stop };
}
