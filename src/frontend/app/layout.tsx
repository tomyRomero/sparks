import type { Metadata, Viewport } from "next";
import { cookies } from "next/headers";
import { Agbalumo, Bricolage_Grotesque, Courier_Prime, Instrument_Sans, Newsreader } from "next/font/google";
import { siteUrl } from "@/lib/api/config";
import { barColor, THEME_COOKIE, toTheme } from "@/lib/preferences";
import { Providers } from "./providers";
import "./globals.css";

const instrumentSans = Instrument_Sans({ subsets: ["latin"], variable: "--font-instrument-sans" });
// The words on the sparks themselves: only the wordmark is on every page, so none of these is worth preloading.
const bricolage = Bricolage_Grotesque({
  subsets: ["latin"],
  axes: ["opsz"],
  variable: "--font-bricolage",
  preload: false,
});
const newsreader = Newsreader({ subsets: ["latin"], axes: ["opsz"], variable: "--font-newsreader", preload: false });
const agbalumo = Agbalumo({ subsets: ["latin"], weight: "400", variable: "--font-agbalumo", preload: false });
const courierPrime = Courier_Prime({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-courier-prime",
  preload: false,
});

const fonts = [instrumentSans, bricolage, newsreader, agbalumo, courierPrime].map((font) => font.variable).join(" ");

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: "Sparks", template: "%s · Sparks" },
  description:
    "Share an idea before it’s finished. A film, a book, a joke, a haiku: say it in one sentence and Sparks drafts the rest.",
  openGraph: { siteName: "Sparks", type: "website" },
  // The preview images are wide, so X shows them large.
  twitter: { card: "summary_large_image" },
};

const chosenTheme = async () => toTheme((await cookies()).get(THEME_COOKIE)?.value);

export async function generateViewport(): Promise<Viewport> {
  const theme = await chosenTheme();
  return {
    themeColor: (["light", "dark"] as const).map((scheme) => ({
      media: `(prefers-color-scheme: ${scheme})`,
      color: barColor(theme, scheme),
    })),
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const theme = await chosenTheme();
  return (
    <html lang="en" data-theme={theme === "system" ? undefined : theme} className={fonts}>
      <body>
        <Providers theme={theme} renderedAt={new Date().getTime()}>
          {children}
        </Providers>
      </body>
    </html>
  );
}
