import { Empty } from "@/components/ui/empty";

export function WallEmpty(props: Pick<React.ComponentProps<typeof Empty>, "line" | "action">) {
  return <Empty {...props} className="pt-11 text-center *:mx-auto md:px-12 md:pt-16 md:text-left md:*:mx-0" />;
}
