import { LoaderCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { SearchIcon } from "./icons";

type FindFieldProps = Omit<React.ComponentProps<"input">, "type"> & {
  /** The field's name for a screen reader; the placeholder says it to everyone else. */
  label: string;
  /** The page is for searching: on a computer the field is as tall as its head. */
  large?: boolean;
  waiting?: boolean;
  /** What stands at its end. */
  children?: React.ReactNode;
};

/** A field to look for something in: a filled pill with a glass at its start. */
export function FindField({ label, large = false, waiting = false, className, children, ...props }: FindFieldProps) {
  const signStyle = cn("ml-3.5 size-5.5 shrink-0", large && "wide:ml-6 wide:size-6.75");
  return (
    <div
      className={cn(
        "flex h-control items-center rounded-full bg-[light-dark(var(--room),var(--say))] focus-within:shadow-[inset_0_0_0_2.5px_var(--blue)]",
        large && "wide:h-18.5",
        className,
      )}
    >
      {waiting ? (
        <LoaderCircle aria-hidden className={cn(signStyle, "animate-spin stroke-[1.9] text-blue")} />
      ) : (
        <SearchIcon className={cn(signStyle, "text-soft")} />
      )}
      <input
        type="search"
        aria-label={label}
        autoComplete="off"
        className={cn(
          "h-full min-w-0 flex-1 bg-transparent px-2.5 text-lead outline-none placeholder:text-soft [&::-webkit-search-cancel-button]:hidden",
          large && "wide:px-4 wide:text-xl",
        )}
        {...props}
      />
      {children}
    </div>
  );
}
