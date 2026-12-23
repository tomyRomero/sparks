import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

/** One that can't be pressed turns grey, but not one that's busy doing what it was pressed for. */
export const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 rounded-full text-control whitespace-nowrap transition-[filter,background-color,color] disabled:cursor-default not-aria-busy:disabled:bg-say not-aria-busy:disabled:text-soft [&_svg]:size-[21px] [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        primary: "bg-blue text-on-blue not-disabled:hover:brightness-110",
        secondary: "bg-say text-ink not-disabled:hover:brightness-95",
        /** Words alone, for what sits beside a real button. */
        ghost: "text-soft not-disabled:hover:text-ink not-aria-busy:disabled:bg-transparent",
        danger: "bg-like text-on-blue not-disabled:hover:brightness-110",
      },
      size: {
        sm: "h-touch px-4",
        md: "h-control px-5",
        lg: "h-form px-7.5",
        icon: "size-control",
      },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

type ButtonProps = React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    /** Renders the child (a link, say) with the button's styling. */
    asChild?: boolean;
  };

export function Button({ className, variant, size, asChild = false, ...props }: ButtonProps) {
  const Component = asChild ? Slot : "button";
  return <Component className={cn(buttonVariants({ variant, size }), className)} {...props} />;
}
