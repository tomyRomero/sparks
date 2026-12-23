import Image from "next/image";
import { cn } from "@/lib/utils";

type AvatarProps = {
  name: string;
  src: string | null;
  /** Its width, or one for a phone and one for a computer. */
  size?: number | readonly [phone: number, computer: number];
  /** The green dot. Left out where nobody's presence is shown. */
  online?: boolean;
  /** A round sign on its lower right edge: a plus, a heart. Initials move up to clear it. */
  sign?: React.ReactNode;
  className?: string;
};

/** Pale enough for print ink in either theme: the light grounds the sparks stand on. */
const grounds = ["#ccd8dd", "#f5cbbb", "#bdd4cf", "#e5dac3", "#bfe0e0", "#f9d8bd", "#d3dff3", "#fbe8b1", "#dad7f0"];

/** A member's picture, or their initials on a colour picked by their name. */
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
          style={{ backgroundColor: grounds[hash(name) % grounds.length] }}
          className="@container-size grid size-full place-items-center rounded-[inherit] text-print"
        >
          {/* Drawn by CSS: as text, the initials would count as part of a button's visible label. */}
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
      {/* The dot comes and goes without the picture loading again. */}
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

function hash(text: string) {
  let value = 0;
  for (const char of text) value = (value * 31 + char.charCodeAt(0)) >>> 0;
  return value;
}
