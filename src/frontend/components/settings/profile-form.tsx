"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { CharacterCount } from "@/components/ui/character-count";
import { Field, FieldMessage, fieldDescription } from "@/components/ui/field";
import { FormMessage } from "@/components/ui/form-message";
import { Input, Textarea } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "@/lib/api/client";
import { ApiError, errorMessage } from "@/lib/api/problem";
import type { Profile } from "@/lib/api/types";
import { stopIfInvalid, useLastingField, useRefusedFocus } from "@/lib/forms";
import { limits } from "@/lib/limits";
import { updateCachedPerson } from "@/lib/queries/cache";
import { queryKeys } from "@/lib/queries/keys";
import { forgetWords, places } from "@/lib/unsent-words";
import { displayNameProblem } from "@/lib/validation";
import { PictureField } from "./picture-field";
import { settingsColumnStyle, settingsSectionStyle } from "./settings-section";
import { UnsavedGuard } from "./unsaved-guard";

type Values = { displayName: string; bio: string };
type State = {
  values?: Values;
  /** What the API had against each of them. */
  refused?: Partial<Values>;
  error?: string;
};

export function ProfileForm({ profile: initial }: { profile: Profile }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [profile, setProfile] = useState(initial);
  const [pictureProblem, setPictureProblem] = useState<string | null>(null);
  const displayName = useLastingField(places.name, profile.displayName, displayNameProblem);
  const bio = useLastingField(places.bio, profile.bio ?? "", () => undefined);

  // Names and pictures are baked into every cached spark and comment, so
  // those lists reload the next time they're shown; the sidebar reloads now.
  function changed(updated: Profile) {
    const { username, displayName, bio, avatarUrl } = updated;
    setProfile(updated);
    updateCachedPerson(queryClient, username, (person) => ({ ...person, displayName, bio, avatarUrl }));
    void queryClient.invalidateQueries({ queryKey: queryKeys.posts });
    void queryClient.invalidateQueries({ queryKey: queryKeys.comments });
    router.refresh();
  }

  const [state, save, pending] = useActionState<State, FormData>(async (_, form) => {
    const values: Values = {
      displayName: String(form.get("displayName")).trim(),
      bio: String(form.get("bio")).trim(),
    };
    try {
      changed(await api<Profile>("/users/me", { method: "PATCH", json: values }));
    } catch (error) {
      const refused = refusedFields(error);
      return refused ? { values, refused } : { error: errorMessage(error) };
    }
    toast.success("Saved");
    return {};
  }, {});
  const { values, refused } = state;
  useRefusedFocus(state, refused?.displayName ? "displayName" : refused?.bio && "bio");

  // The API's word on a field holds until that field is changed.
  const nameError =
    displayName.error ?? (values?.displayName === displayName.value.trim() ? refused?.displayName : undefined);
  const bioError = values?.bio === bio.value.trim() ? refused?.bio : undefined;
  const newName = displayName.value.trim() !== profile.displayName;
  const newBio = bio.value.trim() !== (profile.bio ?? "");
  useEffect(() => {
    if (!newName) forgetWords(places.name);
    if (!newBio) forgetWords(places.bio);
  }, [newName, newBio]);
  return (
    <section aria-label="Profile" className={settingsSectionStyle}>
      <PictureField
        profile={profile}
        onChanged={changed}
        onProblem={setPictureProblem}
        describedBy={pictureProblem ? "picture-message" : undefined}
      />
      <form
        action={save}
        noValidate
        onSubmit={(event) => stopIfInvalid(event, [["displayName", displayName]])}
        className={settingsColumnStyle}
      >
        {pictureProblem && (
          <FieldMessage id="picture-message" role="alert" tone="error">
            {pictureProblem}
          </FieldMessage>
        )}
        <Field
          id="displayName"
          label="Name"
          error={nameError}
          aside={<CharacterCount length={displayName.value.length} max={limits.displayNameMax} />}
        >
          <Input
            id="displayName"
            name="displayName"
            autoComplete="name"
            required
            maxLength={limits.displayNameMax}
            data-unsent={newName || undefined}
            {...displayName.props}
            {...fieldDescription("displayName", nameError)}
          />
        </Field>
        <Field
          id="bio"
          label="Bio"
          error={bioError}
          aside={<CharacterCount length={bio.value.length} max={limits.bioMax} />}
        >
          <Textarea
            id="bio"
            name="bio"
            maxLength={limits.bioMax}
            data-unsent={newBio || undefined}
            {...bio.props}
            {...fieldDescription("bio", bioError)}
          />
        </Field>
        {state.error && <FormMessage tone="error">{state.error}</FormMessage>}
        <div className="flex items-center gap-4 text-label text-soft">
          <Button type="submit" size="lg" disabled={pending || !(newName || newBio)} aria-busy={pending}>
            {pending ? "Saving…" : "Save"}
          </Button>
          <span className="min-w-0 wrap-anywhere">@{profile.username} stays the same.</span>
        </div>
      </form>
      <UnsavedGuard
        unsaved={newName || newBio}
        onDiscard={() => {
          forgetWords(places.name);
          forgetWords(places.bio);
        }}
      />
    </section>
  );
}

function refusedFields(error: unknown): Partial<Values> | null {
  if (!(error instanceof ApiError)) return null;
  const refused = { displayName: error.fieldError("displayName"), bio: error.fieldError("bio") };
  return refused.displayName || refused.bio ? refused : null;
}

/** The form's shape while the profile loads. */
export function ProfileFormSkeleton() {
  return (
    <div aria-hidden className={settingsSectionStyle}>
      <div className="flex items-center gap-4 wide:grid wide:content-start">
        <Skeleton className="size-24 rounded-full wide:size-40" />
        <Skeleton className="h-control w-39 rounded-full" />
      </div>
      <div className={settingsColumnStyle}>
        <div className="grid gap-2">
          <Skeleton className="my-0.75 h-3.5 w-12" />
          <Skeleton className="h-form rounded-field" />
        </div>
        <div className="grid gap-2">
          <Skeleton className="my-0.75 h-3.5 w-8" />
          <Skeleton className="h-26 rounded-field" />
        </div>
        <Skeleton className="h-form w-24 rounded-full" />
      </div>
    </div>
  );
}
