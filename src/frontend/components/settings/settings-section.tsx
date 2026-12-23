/** What it's about, and beside that on a computer, what there is to set. */
export const settingsSectionStyle =
  "grid gap-4 px-gutter pt-6.5 pb-7 md:px-0 md:py-8 wide:grid-cols-[260px_minmax(0,1fr)] wide:gap-x-16 wide:gap-y-0 wide:py-9";

export const settingsColumnStyle = "grid gap-5 wide:max-w-140 wide:gap-6";

export function SettingsSection({ title, children }: { title: string; children: React.ReactNode }) {
  const id = `${title.toLowerCase()}-title`;
  return (
    <section aria-labelledby={id} className={settingsSectionStyle}>
      <h2 id={id} className="text-section">
        {title}
      </h2>
      <div className={settingsColumnStyle}>{children}</div>
    </section>
  );
}
