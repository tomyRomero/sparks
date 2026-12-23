/** Writing takes the page's whole width, for the form and its preview side by side. */
export default function ComposeLayout({ children }: { children: React.ReactNode }) {
  return (
    <main id="main" className="mx-auto w-full pb-22.5 md:w-column wide:mx-0 wide:w-auto wide:pt-6">
      {children}
    </main>
  );
}
