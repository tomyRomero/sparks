"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { LaptopIcon, PhoneIcon } from "@/components/ui/icons";
import { LocalTime } from "@/components/ui/local-time";
import { api } from "@/lib/api/client";
import type { Session } from "@/lib/api/types";
import { deviceName, isHandheld } from "@/lib/device";
import { showError } from "@/lib/show-error";
import { useReturnFocus } from "@/lib/use-return-focus";
import { SettingsSection } from "./settings-section";

const inWords = ["", "", "two", "three", "four", "five", "six", "seven", "eight", "nine"];

export function Devices({ sessions }: { sessions: Session[] }) {
  const router = useRouter();
  const [ending, setEnding] = useState<Session | "others">();
  const [pending, startEnding] = useTransition();
  const others = sessions.length - 1;
  // The button pressed goes with its row.
  const returnFocus = useReturnFocus(pending);
  useEffect(() => {
    if (!pending) returnFocus();
  }, [pending, returnFocus]);

  function end(which: Session | "others") {
    setEnding(which);
    startEnding(async () => {
      try {
        await api(`/users/me/sessions${which === "others" ? "" : `/${which.id}`}`, { method: "DELETE" });
      } catch (error) {
        showError(error);
        return;
      }
      toast.success(
        which === "others"
          ? "Signed out everywhere else"
          : `Signed out of ${deviceName(which.userAgent) ?? "another device"}`,
      );
      // Busy until the list comes back without it.
      startEnding(() => router.refresh());
    });
  }

  return (
    <SettingsSection title="Where you’re signed in">
      <ul>
        {sessions.map((session) => {
          const { id, userAgent, lastSeenAt, current } = session;
          const name = deviceName(userAgent) ?? "Another device";
          const Icon = isHandheld(userAgent) ? PhoneIcon : LaptopIcon;
          return (
            <li key={id} className="flex min-h-16 items-center gap-2.75 py-2.25">
              <span className="grid size-control shrink-0 place-items-center rounded-full bg-say wide:size-12.5">
                <Icon />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-name">{name}</p>
                <p className="text-small/[1.35] text-soft">
                  {current ? "This device" : <LocalTime at={lastSeenAt} format="used" />}
                </p>
              </div>
              {!current && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="pr-0.5 pl-3.5 text-ink"
                  onClick={() => end(session)}
                  disabled={pending}
                  aria-busy={pending && ending === session}
                >
                  {pending && ending === session ? "Signing out…" : "Sign out"}
                  <span className="sr-only"> of {name}</span>
                </Button>
              )}
            </li>
          );
        })}
      </ul>
      {others > 1 && (
        <Button
          variant="secondary"
          className="justify-self-start"
          onClick={() => end("others")}
          disabled={pending}
          aria-busy={pending && ending === "others"}
        >
          {pending && ending === "others" ? "Signing out…" : `Sign out of the other ${inWords[others] ?? others}`}
        </Button>
      )}
    </SettingsSection>
  );
}
