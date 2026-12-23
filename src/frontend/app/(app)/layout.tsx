import { BottomBar } from "@/components/shell/bottom-bar";
import { ScrollEdge } from "@/components/shell/scroll-edge";
import { SearchShortcut } from "@/components/shell/search-shortcut";
import { SessionWatch } from "@/components/shell/session-watch";
import { SideMenu } from "@/components/shell/side-menu";
import { getViewer } from "@/lib/auth/viewer";
import { LiveProvider } from "@/lib/realtime/live";

/**
 * One frame for every page, so moving between sections never rebuilds the
 * navigation. Each group fills the space beside the menu its own way.
 */
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const viewer = await getViewer();
  const page = (
    <>
      <a
        href="#main"
        className="sr-only z-50 rounded-full bg-blue px-5 py-3 text-control text-on-blue focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to content
      </a>
      <div className="min-h-dvh wide:grid wide:grid-cols-[var(--spacing-menu)_minmax(0,var(--spacing-page))] wide:justify-center wide:gap-x-13.5 wide:px-8">
        <SideMenu viewer={viewer} />
        {children}
      </div>
      {viewer && <BottomBar viewer={viewer} />}
      <ScrollEdge />
      <SearchShortcut />
    </>
  );

  // Keyed by member so a new sign-in gets a new connection.
  return viewer ? (
    <LiveProvider key={viewer.id} viewerId={viewer.id}>
      {page}
      <SessionWatch />
    </LiveProvider>
  ) : (
    page
  );
}
