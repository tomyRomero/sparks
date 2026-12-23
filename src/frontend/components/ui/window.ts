/** Everything behind a window, dimmed. */
export const veilStyle = "fixed inset-0 z-40 animate-fade bg-veil";

/** A small window: from the foot of a phone, in the middle of a computer. */
export const windowStyle =
  "window fixed z-40 flex flex-col overflow-hidden shadow-window max-md:inset-x-0 max-md:bottom-0 max-md:max-h-[calc(100dvh-40px)] max-md:animate-rise max-md:rounded-t-window md:top-1/2 md:left-1/2 md:max-h-[calc(100dvh-72px)] md:w-[440px] md:max-w-[calc(100vw-2rem)] md:-translate-x-1/2 md:-translate-y-1/2 md:animate-fade md:rounded-window";

export const windowTitleStyle = "text-[24px]/[1.2] font-heavy tracking-[-0.02em] text-balance";
