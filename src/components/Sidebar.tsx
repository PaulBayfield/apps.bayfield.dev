import { BarChart, Clock, Folder, Gear, LayoutGrid, ShieldCheck, Table, Users } from "@paulbayfield/ui";
import { useMemo } from "react";
import { useShell } from "@paulbayfield/ui";
import type { App } from "../lib/api";
import { byCategory, useApp } from "../lib/app";
import { recordOpened, useRecent } from "../lib/local";
import { useSettings } from "../lib/settings";
import { AppIcon } from "./AppIcon";

/** Apps' rows in the shared sidebar: the pages, favorites, categories, then Settings at the bottom (as in Notes). */
export function AppsSidebar({ favorites }: { favorites: App[] }) {
  const { t } = useSettings();
  const { route, navigate, apps, targetOf, me } = useApp();
  const { openSettings } = useShell();
  const recent = useRecent();
  const categories = useMemo(() => byCategory(apps ?? []).filter(([c]) => c), [apps]);
  const recentCount = recent.entries.filter((e) => apps?.some((a) => a.id === e.id)).length;

  return (
    <>
      <nav className="sidebar-nav">
        <button className={`sidebar-row${route.name === "home" ? " active" : ""}`} onClick={() => navigate({ name: "home" })}>
          <LayoutGrid />
          <span className="row-label">{t("home")}</span>
          {apps && <span className="row-meta">{apps.length}</span>}
        </button>
        <button className={`sidebar-row${route.name === "recent" ? " active" : ""}`} onClick={() => navigate({ name: "recent" })}>
          <Clock />
          <span className="row-label">{t("recent")}</span>
          {recentCount > 0 && <span className="row-meta">{recentCount}</span>}
        </button>
      </nav>

      {/* Only the lists scroll; the header and pages stay put. */}
      <div className="sidebar-scroll">
        {me?.isAdmin && (
          <div className="sidebar-group">
            <div className="sidebar-group-title">{t("administration")}</div>
            {(
              [
                ["overview", "adminOverview", <BarChart key="o" />],
                ["users", "adminUsers", <Users key="u" />],
                ["access", "adminAccess", <ShieldCheck key="p" />],
                ["activity", "adminActivity", <Table key="a" />],
              ] as const
            ).map(([tab, label, icon]) => (
              <button key={tab} className={`sidebar-row${route.name === "admin" && route.tab === tab ? " active" : ""}`} onClick={() => navigate({ name: "admin", tab })}>
                {icon}
                <span className="row-label">{t(label)}</span>
              </button>
            ))}
          </div>
        )}
        {favorites.length > 0 && (
          <div className="sidebar-group">
            <div className="sidebar-group-title">{t("favorites")}</div>
            {favorites.map((app, i) => (
              <a
                key={app.id}
                className="sidebar-row"
                href={app.url}
                target={targetOf(app)}
                rel="noopener noreferrer"
                title={app.name}
                onClick={() => recordOpened(app.id)}
                onAuxClick={(e) => e.button === 1 && recordOpened(app.id)}
              >
                <AppIcon app={app} size={18} />
                <span className="row-label">{app.name}</span>
                {i < 9 && <kbd className="row-kbd">{i + 1}</kbd>}
              </a>
            ))}
          </div>
        )}
        {categories.length > 0 && (
          <div className="sidebar-group">
            <div className="sidebar-group-title">{t("categories")}</div>
            {categories.map(([category, list]) => (
              <button
                key={category}
                className={`sidebar-row${route.name === "category" && route.category === category ? " active" : ""}`}
                onClick={() => navigate({ name: "category", category })}
                title={category}
              >
                <Folder />
                <span className="row-label">{category}</span>
                <span className="row-meta">{list.length}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* As in Notes. */}
      <nav className="sidebar-footer">
        <button className="sidebar-row" onClick={() => openSettings()}>
          <Gear size={15} />
          <span className="row-label">{t("settings")}</span>
          <span className="keys">
            <kbd>Ctrl</kbd>
            <kbd>,</kbd>
          </span>
        </button>
      </nav>
    </>
  );
}
