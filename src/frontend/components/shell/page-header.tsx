import { cn } from "@/lib/utils";
import { BackButton } from "./back-button";
import { PageBand } from "./page-band";

type PageHeaderProps = {
  title: string;
  /** Show a back button, going here when there's no history to go back to. */
  back?: string;
  /** The same on phones only: a computer's side menu already leads there. */
  phoneBack?: string;
  /** Below it, on a computer. */
  className?: string;
  children?: React.ReactNode;
};

/** A page's name, and what stands at the end of its line. */
export function PageHeader({ title, back = "", phoneBack = back, className = "wide:mb-4", children }: PageHeaderProps) {
  return (
    <PageBand className={className} headClassName="pr-gutter md:pr-0">
      {phoneBack && (
        <BackButton
          fallback={phoneBack}
          className={cn("ml-0.5 md:-ml-3 wide:absolute wide:-left-13 wide:ml-0", !back && "wide:hidden")}
        />
      )}
      <h1 className={cn("flex-1 truncate text-title", !phoneBack && "ml-gutter md:ml-0")}>{title}</h1>
      {children}
    </PageBand>
  );
}
