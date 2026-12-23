/** Whose wall it is: a column on a phone, and on a computer face, words and buttons in a row. */
export const wallHeadStyle =
  "grid justify-items-center px-gutter text-center md:grid-cols-[auto_minmax(0,1fr)_auto] md:items-center md:justify-items-start md:gap-x-6.5 md:px-12 md:pt-5.5 md:text-left";

export const wallNameStyle =
  "mt-4 text-[36px]/[1.05] font-heavy tracking-[-0.032em] text-balance wrap-anywhere md:mt-0 md:text-[46px]/[1.05]";

export const wallWordsStyle = "grid justify-items-center md:justify-items-start";

/** Things as large as they hang: one under another on a phone, side by side on a computer. */
export const hungStyle =
  "grid grid-cols-1 justify-items-center gap-12 px-gutter pt-9.5 md:flex md:flex-wrap md:items-start md:gap-x-[clamp(28px,3.3vw,48px)] md:gap-y-13.5 md:px-[clamp(28px,3.3vw,48px)] md:pt-11";

/** Things hung small and close, standing on one line. */
export const closeStyle =
  "grid grid-cols-2 items-end gap-x-4.5 gap-y-8.5 px-gutter pt-7.5 md:grid-cols-[repeat(auto-fill,minmax(180px,1fr))] md:gap-x-8.5 md:gap-y-11 md:px-12 md:pt-11";

/** Three or fewer, with a wall to themselves: on a computer as large as things hang. */
export const fewStyle = "md:flex md:flex-wrap md:*:w-80";

/** What a member said, each with the spark it was about. */
export const saidStyle =
  "grid gap-7.5 px-gutter pt-7 [--mini:56px] md:grid-cols-[repeat(auto-fill,minmax(min(400px,100%),1fr))] md:items-start md:gap-x-11 md:gap-y-9.5 md:px-12 md:pt-10 md:[--mini:72px]";

export const peopleStyle =
  "px-gutter pt-2.5 md:grid-cols-[repeat(auto-fill,minmax(min(380px,100%),1fr))] md:gap-x-11 md:px-12 md:pt-5";
