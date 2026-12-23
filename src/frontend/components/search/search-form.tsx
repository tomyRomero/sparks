import { FindField } from "@/components/ui/find-field";
import { CloseIcon } from "@/components/ui/icons";
import { limits } from "@/lib/limits";
import type { SearchState } from "@/lib/search";
import { SEARCH_BOX_ID } from "@/lib/search-focus";

type SearchFormProps = {
  ref: React.RefObject<HTMLInputElement | null>;
  text: string;
  /** What the page shows, for a search sent before scripts load. */
  search: SearchState;
  waiting: boolean;
  onType: (text: string) => void;
  onSearch: (term: string) => void;
};

/** The field of the search page. Before scripts load it's a plain GET form. */
export function SearchForm({ ref, text, search, waiting, onType, onSearch }: SearchFormProps) {
  return (
    <form
      action="/search"
      role="search"
      className="min-w-0 flex-1"
      onSubmit={(event) => {
        event.preventDefault();
        onSearch(text);
        // On a phone, put the keyboard away to show the results.
        if (window.matchMedia("(pointer: coarse)").matches) ref.current?.blur();
      }}
    >
      <FindField
        ref={ref}
        id={SEARCH_BOX_ID}
        name="q"
        label="Search sparks and people"
        placeholder="Search sparks and people"
        large
        waiting={waiting}
        value={text}
        maxLength={limits.searchMax}
        enterKeyHint="search"
        onChange={(event) => onType(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Escape" && text) {
            event.preventDefault();
            onSearch("");
          }
        }}
        className="peer group/find"
      >
        {text ? (
          <button
            type="button"
            aria-label="Clear the search"
            onClick={() => {
              onSearch("");
              ref.current?.focus();
            }}
            className="grid size-control shrink-0 place-items-center rounded-full text-soft hover:text-ink wide:size-18.5"
          >
            <CloseIcon className="size-5 wide:size-6" />
          </button>
        ) : (
          <kbd
            aria-hidden
            className="mr-5.5 grid size-7 shrink-0 place-items-center rounded-[8px] font-sans text-label font-semibold text-soft shadow-[inset_0_0_0_1.5px_var(--line)] group-focus-within/find:hidden max-wide:hidden"
          >
            /
          </kbd>
        )}
      </FindField>
      {search.tab === "members" ? (
        <input type="hidden" name="type" value="members" />
      ) : (
        search.kinds.map((kind) => <input key={kind} type="hidden" name="kind" value={kind} />)
      )}
    </form>
  );
}
