import { DownIcon } from "@/components/ui/icons";

/** Something arrived below while the reader was further up. */
export function NewMessages({ onOpen }: { onOpen: () => void }) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className="absolute bottom-full left-1/2 mb-3 flex h-touch -translate-x-1/2 animate-rise items-center gap-1.5 rounded-full bg-blue pr-3.5 pl-4.5 text-link font-bold whitespace-nowrap text-on-blue shadow-menu"
    >
      New messages
      <DownIcon className="size-4.5 stroke-[2.6]" />
    </button>
  );
}
