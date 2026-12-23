"use client";

import * as Tooltip from "@radix-ui/react-tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState } from "react";
import { Toaster } from "sonner";
import { CheckIcon, WarningIcon } from "@/components/ui/icons";
import { ClockProvider } from "@/lib/clock";
import type { Theme } from "@/lib/preferences";
import { ThemeProvider, useTheme } from "@/lib/theme";

type ProvidersProps = {
  theme: Theme;
  /** When the server rendered the page. */
  renderedAt: number;
  children: React.ReactNode;
};

export function Providers({ theme, renderedAt, children }: ProvidersProps) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            // Pages arrive with server data; don't refetch it on mount.
            staleTime: 30_000,
            retry: 1,
          },
        },
      }),
  );

  return (
    <ThemeProvider initial={theme}>
      <QueryClientProvider client={queryClient}>
        <ClockProvider renderedAt={renderedAt}>
          <Tooltip.Provider delayDuration={300}>{children}</Tooltip.Provider>
        </ClockProvider>
        <Toasts />
      </QueryClientProvider>
    </ThemeProvider>
  );
}

/** Ink on paper turned round, above the phone's bar and the foot of a computer's window. */
function Toasts() {
  const { theme } = useTheme();
  return (
    <Toaster
      position="bottom-center"
      theme={theme}
      duration={4000}
      offset={32}
      mobileOffset={{ bottom: 98, left: 16, right: 16 }}
      icons={{
        success: <CheckIcon className="size-[21px] stroke-[2.4]" />,
        error: <WarningIcon className="size-[21px]" />,
      }}
      toastOptions={{
        unstyled: true,
        className:
          "mx-auto flex min-h-12 w-fit max-w-[min(420px,calc(100vw-32px))] items-center gap-2.25 rounded-ground bg-ink px-5 py-3 font-sans text-[16px]/[1.4] font-semibold text-wall shadow-[0_14px_30px_-10px_rgb(0_0_0/0.45)]",
        classNames: {
          description: "text-small font-normal opacity-80",
          actionButton: "-my-3 -mr-2 h-touch shrink-0 px-2 font-bold underline underline-offset-3",
        },
      }}
    />
  );
}
