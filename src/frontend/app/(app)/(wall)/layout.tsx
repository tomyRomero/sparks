/** As wide as the window, up to the side menu. */
export default function WallLayout({ children }: { children: React.ReactNode }) {
  return (
    <main id="main" className="wide:mr-[min(-2rem,40.25rem-50vw)] wide:-ml-6.5">
      {children}
    </main>
  );
}
