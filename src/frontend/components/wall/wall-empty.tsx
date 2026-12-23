import { Empty } from "@/components/ui/empty";

/** Nothing hangs here yet: under the face on a phone, under the tabs on a computer. */
export function WallEmpty(props: Pick<React.ComponentProps<typeof Empty>, "line" | "action">) {
  return (
    <Empty
      {...props}
      className="pt-11 text-center *:mx-auto md:px-12 md:pt-13 md:text-left md:*:mx-0 wide:pt-13 [&>p]:text-balance"
    />
  );
}
