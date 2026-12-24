import Image from "next/image";
import { cn } from "@/lib/utils";
import type { Spark } from "./spark";

type PictureProps = {
  spark: Pick<Spark, "imageUrl" | "imageDescription">;
  sizes: string;
  eager?: boolean;
  /** Has to set the size, or the page would move when the picture loads. */
  className?: string;
  imageClassName?: string;
  onLoad?: (image: HTMLImageElement) => void;
};

/** Without a description from its author, the object around it names it. */
export function Picture({ spark, sizes, eager = false, className, imageClassName, onLoad }: PictureProps) {
  if (!spark.imageUrl) return null;
  return (
    <span className={cn("relative block overflow-hidden", className)}>
      <Image
        src={spark.imageUrl}
        alt={spark.imageDescription ?? ""}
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
