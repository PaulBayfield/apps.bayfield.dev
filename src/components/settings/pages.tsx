// Apps' settings: its own account pages (the Authentik account: profile, password, two-factor), the
// shared Preferences (with Apps' rows), Shortcuts and About. Signed out: only the last three.
// And its shortcuts, listed with the shared ones.

import { AboutPage, Info, Key, Keyboard, PreferencesPage, Shield, ShortcutsPage, Sliders, UserIcon, type AppShortcut, type SettingsGroup } from "@paulbayfield/ui";
import type { App } from "../../lib/api";
import type { AppContextValue } from "../../lib/app";
import { useSettings } from "../../lib/settings";
import { AccountPage, PasswordPage, SecurityPage } from "./AccountPages";
import { AppsPreferences } from "./AppPages";

const DIGITS = ["1", "2", "3", "4", "5", "6", "7", "8", "9"];

/** 1–9 open the favorites, in starred order. */
export function useShortcuts({ launch }: AppContextValue, favorites: App[]): AppShortcut[] {
  const { t } = useSettings();
  return [{ keys: ["1", "…", "9"], label: t("scFavorites"), key: DIGITS, run: (k) => favorites[Number(k) - 1] && launch(favorites[Number(k) - 1]) }];
}

export function useSettingsPages({ me }: AppContextValue, shortcuts: AppShortcut[]): SettingsGroup[] {
  const { t } = useSettings();
  return [
    ...(me
      ? [
          {
            label: t("account"),
            items: [
              { id: "account", label: t("account"), icon: <UserIcon />, render: () => <AccountPage /> },
              { id: "password", label: t("password"), icon: <Key />, render: () => <PasswordPage /> },
              { id: "security", label: t("twoFactorShort"), icon: <Shield />, render: () => <SecurityPage /> },
            ],
          },
        ]
      : []),
    {
      label: t("settings"),
      items: [
        {
          id: "preferences",
          label: t("preferences"),
          icon: <Sliders />,
          render: () => (
            <PreferencesPage appName={t("appName")}>
              <AppsPreferences />
            </PreferencesPage>
          ),
        },
        { id: "shortcuts", label: t("shortcuts"), icon: <Keyboard />, render: () => <ShortcutsPage shortcuts={shortcuts} panel /> },
      ],
    },
    {
      label: t("appName"),
      items: [{ id: "about", label: t("about"), icon: <Info />, render: () => <AboutPage appName={t("appName")} description={t("aboutText")} repo="PaulBayfield/apps.bayfield.dev" /> }],
    },
  ];
}
