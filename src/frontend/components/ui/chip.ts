import { cn } from "@/lib/utils";

/** A rounded filter control, dark while it's narrowing what's shown. */
export function chipStyle(on: boolean, className?: string) {
  return cn(
    "inline-flex h-touch shrink-0 items-center gap-1.5 rounded-full px-4 text-[15px] font-semibold whitespace-nowrap transition-colors [&_svg]:size-4 [&_svg]:shrink-0",
    on ? "bg-ink text-wall" : "bg-say text-ink",
    className,
  );
}
