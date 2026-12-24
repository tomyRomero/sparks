"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState } from "react";
import { Toaster } from "sonner";
import { CheckIcon, WarningIcon } from "@/components/ui/icons";
import { ClockProvider } from "@/lib/clock";
import type { Theme } from "@/lib/preferences";
import { ThemeProvider, useTheme } from "@/lib/theme";

type ProvidersProps = {
  theme: Theme;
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
        <ClockProvider renderedAt={renderedAt}>{children}</ClockProvider>
        <Toasts />
      </QueryClientProvider>
    </ThemeProvider>
  );
}

function Toasts() {
  const { theme } = useTheme();
  return (
    <Toaster
      position="bottom-center"
      theme={theme}
      duration={4000}
      offset={32}
      mobileOffset={{ bottom: 98, left: 0, right: 0 }}
      // As wide as the widest toast, which stands in its middle.
      style={{ "--width": "420px" } as React.CSSProperties}
      icons={{
        success: <CheckIcon className="size-[21px] stroke-[2.4]" />,
        error: <WarningIcon className="size-[21px]" />,
      }}
      toastOptions={{
        unstyled: true,
        // As wide as its words; the default is as wide as a phone.
        className:
          "inset-x-0 mx-auto flex min-h-12 w-fit! max-w-[min(420px,calc(100vw-32px))] items-center gap-2.25 rounded-ground bg-ink px-5 py-3 font-sans text-base/[1.4] font-semibold text-wall shadow-[0_14px_30px_-10px_rgb(0_0_0/0.45)]",
        classNames: {
          description: "text-small font-normal opacity-80",
          actionButton: "-my-3 -mr-2 h-touch shrink-0 px-2 font-bold underline underline-offset-3",
        },
      }}
    />
  );
}
