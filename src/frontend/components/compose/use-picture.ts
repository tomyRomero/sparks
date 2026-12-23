"use client";

import { useState } from "react";
import { api } from "@/lib/api/client";
import { errorMessage } from "@/lib/api/problem";
import type { UploadedImage } from "@/lib/api/types";
import type { DraftImage } from "@/lib/compose-draft";
import { imageProblem, POST_IMAGE_MAX_BYTES } from "@/lib/images";

/** Uploading or painting a spark's picture, one at a time. */
export function usePicture(onChange: (image: DraftImage) => void) {
  const [busy, setBusy] = useState<"uploading" | "painting" | null>(null);
  const [error, setError] = useState<string>();

  async function run(kind: "uploading" | "painting", work: () => Promise<UploadedImage>) {
    if (busy) return;
    setBusy(kind);
    setError(undefined);
    try {
      onChange({ ...(await work()), uploadedAt: Date.now() });
    } catch (failure) {
      setError(errorMessage(failure));
    } finally {
      setBusy(null);
    }
  }

  function upload(file: File) {
    const problem = imageProblem(file, POST_IMAGE_MAX_BYTES);
    if (problem) {
      setError(problem);
      return;
    }
    const form = new FormData();
    form.append("file", file);
    void run("uploading", () => api<UploadedImage>("/images", { method: "POST", body: form }));
  }

  function paint(prompt: string) {
    void run("painting", () => api<UploadedImage>("/ai/images", { method: "POST", json: { prompt: prompt.trim() } }));
  }

  return { busy, error, upload, paint };
}
