import { cn } from "@/lib/utils";
import { SearchIcon } from "./icons";

type FindFieldProps = Omit<React.ComponentProps<"input">, "type"> & {
  /** The field's name for a screen reader; the placeholder says it to everyone else. */
  label: string;
};

/** A field to look for something in: a filled pill with a glass at its start. */
export function FindField({ label, className, ...props }: FindFieldProps) {
  return (
    <div
      className={cn(
        "flex h-control items-center rounded-full bg-[light-dark(var(--room),var(--say))] focus-within:shadow-[inset_0_0_0_2.5px_var(--blue)]",
        className,
      )}
    >
      <SearchIcon className="ml-3.5 size-5.5 shrink-0 text-soft" />
      <input
        type="search"
        aria-label={label}
        autoComplete="off"
        className="h-full min-w-0 flex-1 bg-transparent px-2.5 text-lead outline-none placeholder:text-soft [&::-webkit-search-cancel-button]:hidden"
        {...props}
      />
    </div>
  );
}
