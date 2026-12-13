// Apps' results in the search palette (Ctrl+K): the apps (opening one), the pages, and (when
// searching) the categories. The shell adds the settings pages.

import { BarChart, Clock, Folder, LayoutGrid, ShieldCheck, Table, Users } from "@paulbayfield/ui";
import { useCallback, type ReactNode } from "react";
import type { SearchResult, SearchSource } from "@paulbayfield/ui";
import { hostOf } from "../lib/api";
import { byCategory, type AppContextValue } from "../lib/app";
import type { StringKey } from "../lib/i18n";
import { useSettings } from "../lib/settings";
import { AppIcon } from "./AppIcon";
import { matches } from "./AppsPage";

export function useSearch({ apps, me, navigate, launch }: AppContextValue): SearchSource {
  const { t } = useSettings();
  return useCallback(
    (q, keep) => {
      const out: SearchResult[] = [];
      for (const a of (apps ?? []).filter((a) => matches(a, q)).slice(0, q ? 30 : 8))
        out.push({ key: `app:${a.id}`, section: t("apps"), title: a.name, extra: hostOf(a.url), icon: <AppIcon app={a} size={16} />, run: () => launch(a) });
      const pages: [StringKey, ReactNode, () => void][] = [
        ["home", <LayoutGrid size={16} />, () => navigate({ name: "home" })],
        ["recent", <Clock size={16} />, () => navigate({ name: "recent" })],
        ...(me?.isAdmin
          ? ([
              ["adminOverview", <BarChart size={16} />, () => navigate({ name: "admin", tab: "overview" })],
              ["adminUsers", <Users size={16} />, () => navigate({ name: "admin", tab: "users" })],
              ["adminAccess", <ShieldCheck size={16} />, () => navigate({ name: "admin", tab: "access" })],
              ["adminActivity", <Table size={16} />, () => navigate({ name: "admin", tab: "activity" })],
            ] as [StringKey, ReactNode, () => void][])
          : []),
      ];
      for (const [label, icon, run] of pages) if (keep(t(label))) out.push({ key: `page:${label}`, section: t("pages"), title: t(label), icon, run });
      if (q)
        for (const [category, list] of byCategory(apps ?? []).filter(([c]) => c && keep(c)))
          out.push({ key: `category:${category}`, section: t("categories"), title: category, extra: String(list.length), icon: <Folder size={16} />, run: () => navigate({ name: "category", category }) });
      return out;
    },
    [apps, me, t, navigate, launch],
  );
}
