import { cn } from "@/lib/utils";

/** The line is drawn on the control itself, so it follows its shape in any form. */
const fieldStyle =
  "w-full rounded-[26px] bg-transparent px-4.5 text-[17px] text-ink outline-none placeholder:text-soft shadow-[inset_0_0_0_1.5px_var(--line)] focus-visible:shadow-[inset_0_0_0_2.5px_var(--blue)] aria-invalid:shadow-[inset_0_0_0_2px_var(--like)] disabled:opacity-60";

export function Input({ className, ...props }: React.ComponentProps<"input">) {
  return <input className={cn(fieldStyle, "h-form", className)} {...props} />;
}

/** Grows with its text, so all of it stays in view; where browsers can't, it can be dragged taller. */
export function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      className={cn(
        fieldStyle,
        "field-sizing-content min-h-26 resize-y py-3.5 leading-[1.42] supports-[field-sizing:content]:resize-none",
        className,
      )}
      {...props}
    />
  );
}
