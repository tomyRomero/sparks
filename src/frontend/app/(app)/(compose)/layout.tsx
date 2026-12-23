/** The composer fills the page: the whole screen on a phone, and beside the menu on a computer. */
export default function ComposeLayout({ children }: { children: React.ReactNode }) {
  return (
    <main
      id="main"
      className="mx-auto flex min-h-dvh w-full flex-col md:w-column wide:mx-0 wide:h-dvh wide:min-h-0 wide:w-auto wide:py-6"
    >
      <div className="@container flex flex-1 flex-col wide:min-h-0 wide:overflow-hidden wide:rounded-window wide:shadow-[0_0_0_1px_var(--line)]">
        {children}
      </div>
    </main>
  );
}
