import { BoltIcon } from "@/components/ui/icons";
import { cn } from "@/lib/utils";

export function BoltMark({ className }: { className?: string }) {
  return (
    <span className={cn("inline-grid size-[34px] place-items-center rounded-[10px] bg-blue text-on-blue", className)}>
      <BoltIcon className="size-[58%]" />
    </span>
  );
}

/** The mark and the name, one size on a phone and one on a computer. */
export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2.25 whitespace-nowrap", className)}>
      <BoltMark className="wide:size-10 wide:rounded-[11px]" />
      <span className="font-wordmark text-[26px] leading-none text-ink wide:text-[31px]">Sparks</span>
    </span>
  );
}
