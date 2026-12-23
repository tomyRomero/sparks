"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Avatar } from "@/components/ui/avatar";
import { Button, buttonVariants } from "@/components/ui/button";
import { FieldMessage } from "@/components/ui/field";
import { api } from "@/lib/api/client";
import { errorMessage } from "@/lib/api/problem";
import type { Profile } from "@/lib/api/types";
import { AVATAR_MAX_BYTES, IMAGE_TYPES, imageProblem } from "@/lib/images";
import { cn } from "@/lib/utils";

type PictureFieldProps = { profile: Profile; onChanged: (profile: Profile) => void };

/** The member's picture. It's saved as soon as one is chosen. */
export function PictureField({ profile, onChanged }: PictureFieldProps) {
  const [busy, setBusy] = useState(false);
  // What's wrong with the last one chosen.
  const [problem, setProblem] = useState<string>();

  async function change(send: () => Promise<Profile>) {
    setBusy(true);
    setProblem(undefined);
    try {
      onChanged(await send());
      toast.success("Saved");
    } catch (failure) {
      setProblem(errorMessage(failure));
    } finally {
      setBusy(false);
    }
  }

  function upload(file: File) {
    const wrong = imageProblem(file, AVATAR_MAX_BYTES);
    if (wrong) {
      setProblem(wrong);
      return;
    }
    const form = new FormData();
    form.append("file", file);
    void change(() => api<Profile>("/users/me/avatar", { method: "PUT", body: form }));
  }

  return (
    <fieldset disabled={busy} aria-busy={busy} className="grid content-start gap-3">
      <legend className="sr-only">Picture</legend>
      <div className="flex items-center gap-4 wide:grid wide:justify-items-start">
        <Avatar
          name={profile.displayName}
          src={profile.avatarUrl}
          size={[96, 160]}
          className={cn("transition-opacity", busy && "opacity-50")}
        />
        <div className="flex flex-wrap items-center">
          <label
            className={cn(
              buttonVariants({ variant: "secondary" }),
              "outline-offset-3 outline-blue has-focus-visible:outline-3",
              busy && "pointer-events-none",
            )}
          >
            {busy ? "Saving…" : profile.avatarUrl ? "Change picture" : "Add a picture"}
            <input
              type="file"
              accept={IMAGE_TYPES.join(",")}
              aria-describedby={problem && "picture-message"}
              className="sr-only"
              onChange={(event) => {
                const file = event.target.files?.[0];
                event.target.value = "";
                if (file) upload(file);
              }}
            />
          </label>
          {profile.avatarUrl && (
            <Button
              type="button"
              variant="ghost"
              onClick={() => void change(() => api<Profile>("/users/me/avatar", { method: "DELETE" }))}
            >
              Remove<span className="sr-only"> picture</span>
            </Button>
          )}
        </div>
      </div>
      {problem && (
        <FieldMessage id="picture-message" role="alert" tone="error">
          {problem}
        </FieldMessage>
      )}
    </fieldset>
  );
}
