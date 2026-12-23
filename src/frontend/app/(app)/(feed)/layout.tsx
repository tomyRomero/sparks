/** Wide enough for a spark with its talk beside it. */
export default function FeedLayout({ children }: { children: React.ReactNode }) {
  return (
    <main id="main" className="mx-auto w-full pb-22.5 md:w-column wide:mx-0 wide:w-auto wide:pt-6">
      {children}
    </main>
  );
}
