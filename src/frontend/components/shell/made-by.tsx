import { cn } from "@/lib/utils";

export function MadeBy({ className, ...props }: React.ComponentProps<"a">) {
  return (
    <a
      href="https://tomyromero.vercel.app"
      className={cn("flex h-touch w-fit items-center rounded-word text-fine text-soft hover:text-ink", className)}
      {...props}
    >
      Made by Tomy F. Romero
    </a>
  );
}
