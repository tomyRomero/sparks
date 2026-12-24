import { cn } from "@/lib/utils";
import { SearchIcon, SpinnerIcon } from "./icons";

type FindFieldProps = Omit<React.ComponentProps<"input">, "type"> & {
  /** For screen readers; the placeholder says it to everyone else. */
  label: string;
  /** As tall as the page's head on a computer. */
  large?: boolean;
  waiting?: boolean;
  children?: React.ReactNode;
};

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
        <SpinnerIcon className={cn(signStyle, "animate-spin text-blue")} />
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
