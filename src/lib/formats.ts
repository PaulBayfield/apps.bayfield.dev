// Apps' formats, added to the shared ones (@paulbayfield/ui): long dates and app counts.

import type { Formats as SharedFormats, Lang } from "@paulbayfield/ui";
import type { Translate } from "./i18n";

export function appsFormats(lang: Lang, shared: SharedFormats) {
  const longDate = new Intl.DateTimeFormat(shared.locale, { day: "numeric", month: "long", year: "numeric" });
  void lang;
  return {
    longDate: (t: string | Date) => longDate.format(new Date(t)),
    count: (n: number, tr: Translate) => (n === 1 ? tr("oneApp") : tr("nApps", { n: shared.number(n) })),
  };
}
