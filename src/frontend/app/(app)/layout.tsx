import { ComposeWindowProvider } from "@/components/compose/compose-window";
import { SendUnreached } from "@/components/messages/send-unreached";
import { SparkWindowProvider } from "@/components/posts/spark-window";
import { BottomBar } from "@/components/shell/bottom-bar";
import { ScrollEdge } from "@/components/shell/scroll-edge";
import { SearchShortcut } from "@/components/shell/search-shortcut";
import { SessionWatch } from "@/components/shell/session-watch";
import { SideMenu } from "@/components/shell/side-menu";
import { hasDemo } from "@/lib/auth/demo";
import { getViewer } from "@/lib/auth/viewer";
import { ViewerProvider } from "@/lib/auth/viewer-provider";
import { LiveProvider } from "@/lib/realtime/live";

/**
 * One frame for every page, so moving between sections never rebuilds the
 * navigation. Each group fills the space beside the menu its own way.
 */
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const viewer = await getViewer();
  const demo = viewer === null && (await hasDemo());
  const frame = (
    <>
      <a
        href="#main"
        className="sr-only z-50 rounded-full bg-blue px-5 py-3 text-control text-on-blue focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to content
      </a>
      <div className="min-h-dvh wide:grid wide:grid-cols-[var(--spacing-menu)_minmax(0,var(--spacing-page))] wide:justify-center wide:gap-x-13.5 wide:overflow-x-clip wide:px-8">
        <SideMenu viewer={viewer} />
        {children}
      </div>
      {viewer && <BottomBar viewer={viewer} />}
      <ScrollEdge />
      <SearchShortcut />
    </>
  );
  const page = (
    <ViewerProvider viewer={viewer} demo={demo}>
      <SparkWindowProvider>
        {viewer ? <ComposeWindowProvider viewer={viewer}>{frame}</ComposeWindowProvider> : frame}
      </SparkWindowProvider>
    </ViewerProvider>
  );

  // Keyed by member so a new sign-in gets a new connection.
  return viewer ? (
    <LiveProvider key={viewer.id} viewerId={viewer.id}>
      {page}
      <SessionWatch />
      <SendUnreached viewerId={viewer.id} />
    </LiveProvider>
  ) : (
    page
  );
}
