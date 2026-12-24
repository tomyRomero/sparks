"use client";

import { useEffect, useRef, useState } from "react";
import { api } from "@/lib/api/client";
import { errorMessage } from "@/lib/api/problem";
import type { UploadedImage } from "@/lib/api/types";
import type { DraftImage } from "@/lib/compose-draft";
import { imageProblem, POST_IMAGE_MAX_BYTES } from "@/lib/images";

/** One at a time; `stop` drops the one on its way. */
export function usePicture(onChange: (image: DraftImage) => void) {
  const [busy, setBusy] = useState<"uploading" | "painting" | null>(null);
  const [error, setError] = useState<string>();
  const asked = useRef<AbortController>(null);
  useEffect(() => () => asked.current?.abort(), []);

  function stop() {
    asked.current?.abort();
    asked.current = null;
    setBusy(null);
    setError(undefined);
  }

  async function run(
    kind: "uploading" | "painting",
    path: string,
    options: { body: FormData } | { json: object },
    description = "",
  ) {
    if (busy) return;
    const current = new AbortController();
    asked.current = current;
    setBusy(kind);
    setError(undefined);
    try {
      const image = await api<UploadedImage>(path, { method: "POST", signal: current.signal, ...options });
      if (asked.current !== current) return;
      onChange({ ...image, description, uploadedAt: Date.now() });
    } catch (failure) {
      if (asked.current !== current) return;
      setError(errorMessage(failure));
    }
    setBusy(null);
  }

  function upload(file: File) {
    const problem = imageProblem(file, POST_IMAGE_MAX_BYTES);
    if (problem) {
      setError(problem);
      return;
    }
    const form = new FormData();
    form.append("file", file);
    void run("uploading", "/images", { body: form });
  }

  /** The prompt is the picture's first description. */
  function paint(written: string) {
    const prompt = written.trim();
    void run("painting", "/ai/images", { json: { prompt } }, prompt);
  }

  return { busy, error, upload, paint, stop };
}
