import type { Metadata, Viewport } from "next";
import { cookies } from "next/headers";
import { Agbalumo, Bricolage_Grotesque, Courier_Prime, Instrument_Sans, JetBrains_Mono } from "next/font/google";
import { siteUrl } from "@/lib/api/config";
import { barColor, THEME_COOKIE, toTheme } from "@/lib/preferences";
import { Providers } from "./providers";
import "./globals.css";

const instrumentSans = Instrument_Sans({ subsets: ["latin"], variable: "--font-instrument-sans" });
const bricolage = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-bricolage" });
const jetbrainsMono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-jetbrains-mono" });
// The last two are for the wordmark and for movie scripts, too little to preload on every page.
const agbalumo = Agbalumo({ subsets: ["latin"], weight: "400", variable: "--font-agbalumo", preload: false });
const courierPrime = Courier_Prime({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--font-courier-prime",
  preload: false,
});

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: "Sparks", template: "%s · Sparks" },
  description: "Share short creative sparks, write them with AI, and talk them over.",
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
    <html
      lang="en"
      data-theme={theme === "system" ? undefined : theme}
      className={`${instrumentSans.variable} ${bricolage.variable} ${jetbrainsMono.variable} ${agbalumo.variable} ${courierPrime.variable}`}
    >
      <body>
        <Providers theme={theme} renderedAt={new Date().getTime()}>
          {children}
        </Providers>
      </body>
    </html>
  );
}
