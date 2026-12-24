import { ThemeSwitch } from "@/components/shell/theme-switch";
import { AccountSection } from "./account-section";
import { SettingsSection, settingsListStyle } from "./settings-section";

export function Settings({ children }: { children: React.ReactNode }) {
  return (
    <div className={settingsListStyle}>
      {children}
      <SettingsSection title="Appearance">
        <ThemeSwitch />
      </SettingsSection>
      <AccountSection />
    </div>
  );
}
