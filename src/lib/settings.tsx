// Device preferences, kept in localStorage: the shared ones (theme, language, layout) from
// @paulbayfield/ui, plus Apps' own (where apps open, descriptions on the cards).

import { createSettings, type BaseSettings } from "@paulbayfield/ui";
import { strings, type StringKey } from "./i18n";
import { appsFormats } from "./formats";

export type { Theme } from "@paulbayfield/ui";

export interface Settings extends BaseSettings {
  /** "app": each app's own setting (Authentik's "open in new tab"). */
  openIn: "app" | "new" | "same";
  descriptions: boolean;
}

const store = createSettings<Settings, StringKey, ReturnType<typeof appsFormats>>({
  app: "apps",
  defaults: { openIn: "app", descriptions: true, panel: false },
  strings,
  formats: appsFormats,
});

export const SettingsProvider = store.SettingsProvider;
export const useSettings = store.useSettings;
