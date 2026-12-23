import { Button } from "@/components/ui/button";
import { BoltIcon, BrushIcon, PictureIcon } from "@/components/ui/icons";
import { IMAGE_TYPES } from "@/lib/images";

type ComposeToolsProps = {
  /** Left out where the AI has the idea already. */
  onDraft?: () => void;
  onUpload: (file: File) => void;
  onPaint: () => void;
  hasPicture: boolean;
  disabled: boolean;
};

/** What else can be done to a spark that's being written. */
export function ComposeTools({ onDraft, onUpload, onPaint, hasPicture, disabled }: ComposeToolsProps) {
  return (
    <div className="flex flex-wrap gap-2.5 px-gutter pt-4.5 @feed:px-6.5 @feed:pt-5.5">
      {onDraft && (
        <Button type="button" variant="secondary" onClick={onDraft}>
          <BoltIcon /> Draft it for me
        </Button>
      )}
      <Button
        asChild
        variant="secondary"
        className="has-focus-visible:outline-3 has-focus-visible:outline-offset-3 has-focus-visible:outline-blue has-disabled:text-soft"
      >
        <label>
          <PictureIcon /> {hasPicture ? "Change the picture" : "Add a picture"}
          <input
            type="file"
            accept={IMAGE_TYPES.join(",")}
            disabled={disabled}
            className="sr-only"
            onChange={(event) => {
              const file = event.target.files?.[0];
              // So the same file can be picked again.
              event.target.value = "";
              if (file) onUpload(file);
            }}
          />
        </label>
      </Button>
      <Button type="button" variant="secondary" onClick={onPaint} disabled={disabled}>
        <BrushIcon /> Paint one
      </Button>
    </div>
  );
}
