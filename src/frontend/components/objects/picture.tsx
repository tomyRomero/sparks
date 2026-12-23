import Image from "next/image";
import { cn } from "@/lib/utils";

type PictureProps = {
  src: string;
  sizes: string;
  eager?: boolean;
  /** Its shape and place; the picture fills it, so nothing moves when it loads. */
  className?: string;
  imageClassName?: string;
  onLoad?: (image: HTMLImageElement) => void;
};

/** A spark's painted picture. The thing it's on names it, so it has no words of its own. */
export function Picture({ src, sizes, eager = false, className, imageClassName, onLoad }: PictureProps) {
  return (
    <span className={cn("relative block overflow-hidden", className)}>
      <Image
        src={src}
        alt=""
        fill
        sizes={sizes}
        loading={eager ? "eager" : "lazy"}
        fetchPriority={eager ? "high" : undefined}
        onLoad={onLoad && ((event) => onLoad(event.currentTarget))}
        className={cn("object-cover", imageClassName)}
      />
    </span>
  );
}
