export default function SparkLayout({ children }: { children: React.ReactNode }) {
  return (
    <main id="main" className="mx-auto w-full md:w-column wide:mx-0 wide:w-auto wide:pt-6">
      {children}
    </main>
  );
}
