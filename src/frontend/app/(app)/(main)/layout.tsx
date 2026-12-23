/** One column, for the pages about people and what they said. */
export default function MainLayout({ children }: { children: React.ReactNode }) {
  return (
    <main id="main" className="mx-auto w-full pb-22.5 md:w-column wide:mx-0 wide:w-auto wide:max-w-[680px] wide:pt-6">
      {children}
    </main>
  );
}
