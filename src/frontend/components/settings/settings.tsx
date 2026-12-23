import { ThemeSwitch } from "@/components/shell/theme-switch";
import { AccountSection } from "./account-section";
import { SettingsSection } from "./settings-section";

/** Everything below the page's head. The profile comes first, or its shape while it loads. */
export function Settings({ children }: { children: React.ReactNode }) {
  return (
    <div className="divide-y divide-line border-line wide:border-t">
      {children}
      <SettingsSection title="Appearance">
        <ThemeSwitch />
      </SettingsSection>
      <AccountSection />
    </div>
  );
}
