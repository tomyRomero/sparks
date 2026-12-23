/** What a wall hangs on, to the edges of the window. */
export function Wall({ children }: { children: React.ReactNode }) {
  return <div className="min-h-dvh pb-27.5 wall-lit wide:pb-20">{children}</div>;
}
