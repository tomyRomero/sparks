/** One column, as wide as the page gives it beside the menu. */
export default function MainLayout({ children }: { children: React.ReactNode }) {
  return (
    <main id="main" className="mx-auto w-full pb-22.5 md:w-column wide:mx-0 wide:w-auto wide:pt-6">
      {children}
    </main>
  );
}
