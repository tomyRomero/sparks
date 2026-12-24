import Image from "next/image";
import { pickBy } from "@/lib/text";
import { cn } from "@/lib/utils";

type AvatarProps = {
  name: string;
  src: string | null;
  size?: number | readonly [phone: number, computer: number];
  /** Left out where presence isn't shown. */
  online?: boolean;
  /** On the lower right edge: a plus, a heart. */
  sign?: React.ReactNode;
  className?: string;
};

const grounds = ["film", "book", "artwork", "fashion", "photo", "dawn", "quote", "joke", "night"] as const;

export function Avatar({ name, src, size = 40, online = false, sign, className }: AvatarProps) {
  const [phone, computer] = typeof size === "number" ? [size, size] : size;
  return (
    <span
      style={{ "--phone": `${phone}px`, "--computer": `${computer}px` } as React.CSSProperties}
      className={cn("relative inline-block size-(--phone) shrink-0 rounded-full wide:size-(--computer)", className)}
    >
      {src ? (
        <Image
          src={src}
          alt=""
          width={computer}
          height={computer}
          className="size-full rounded-[inherit] bg-[#f6e6cc] object-cover"
        />
      ) : (
        <span
          aria-hidden
          style={{ backgroundColor: `var(--pale-${pickBy(name, grounds)})` }}
          className="@container-size grid size-full place-items-center rounded-[inherit] text-print"
        >
          {/* Drawn by CSS, to keep the initials out of a button's visible label. */}
          <span
            data-initials={initials(name)}
            className={cn(
              "text-[length:max(11px,30cqw)] leading-none font-bold tracking-[-0.02em] before:content-[attr(data-initials)]",
              sign && "-translate-y-[12cqw]",
            )}
          />
        </span>
      )}
      {sign}
      {/* Apart from the picture, which doesn't load again when the dot comes and goes. */}
      {online && (
        <span
          aria-hidden
          className="absolute -right-0.5 -bottom-0.5 box-content size-[max(14px,26.7%)] rounded-full border-[2.5px] border-wall bg-here"
        />
      )}
    </span>
  );
}

function initials(name: string) {
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] ?? "") + (parts.length > 1 ? parts.at(-1)![0] : "")).toUpperCase() || "?";
}
