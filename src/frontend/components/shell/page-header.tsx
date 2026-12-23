import { PageTop } from "@/components/ui/page-top";
import { cn } from "@/lib/utils";
import { BackButton } from "./back-button";
import { WhosAround } from "./whos-around";

type PageHeaderProps = {
  title: string;
  /** Show a back button, going here when there's no history to go back to. */
  back?: string;
  /** The same on phones only: a computer's side menu already leads there. */
  phoneBack?: string;
  children?: React.ReactNode;
};

/** A page's name: a sticky head on a phone, one band with who's around on a computer. */
export function PageHeader({ title, back = "", phoneBack = back, children }: PageHeaderProps) {
  return (
    <>
      <PageTop />
      {/* As wide as the page, whatever width the page keeps its own content to. */}
      <div className="max-wide:contents wide:mb-4 wide:grid wide:min-h-18.5 wide:w-[min(var(--spacing-page),100vw-21.5rem)] wide:grid-cols-[minmax(0,1fr)_minmax(300px,var(--spacing-side))] wide:items-center">
        <header className="sticky top-0 z-20 flex min-h-head items-center gap-1 bg-wall pr-gutter max-wide:in-data-scrolled:shadow-[0_1px_0_var(--line)] md:pr-0 wide:relative wide:pr-6">
          {phoneBack && (
            <BackButton
              fallback={phoneBack}
              className={cn("ml-0.5 md:-ml-3 wide:absolute wide:-left-13 wide:ml-0", !back && "wide:hidden")}
            />
          )}
          <h1 className={cn("flex-1 truncate text-title", !phoneBack && "ml-gutter md:ml-0")}>{title}</h1>
          {children}
        </header>
        <WhosAround />
      </div>
    </>
  );
}
