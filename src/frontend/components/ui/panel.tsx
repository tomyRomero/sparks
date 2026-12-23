import { cn } from "@/lib/utils";

/** For lists of rows on the screens that aren't redrawn yet. */
export function Panel({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("overflow-hidden border-t border-line", className)} {...props} />;
}
