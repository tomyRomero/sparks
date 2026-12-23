/** Something to say where a conversation would be. */
export function RoomNote({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-dvh flex-col items-center justify-center gap-4 px-gutter text-center text-lead text-soft wide:h-full wide:rounded-window wide:bg-room">
      {children}
    </div>
  );
}
