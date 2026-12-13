import { useCallback, useEffect, useMemo, useState } from "react";
import { AppShell, SIGNED_OUT_EVENT, ToastProvider, invalidate, useApi, useToast } from "@paulbayfield/ui";
import { api, type App as AppItem, type AppList, type AuthConfig, type Me, type ServerInfo } from "./lib/api";
import { AppContext, type AppContextValue } from "./lib/app";
import { recordOpened, useFavorites } from "./lib/local";
import { useRouter } from "./lib/router";
import { SettingsProvider, useSettings } from "./lib/settings";
import { AppsSidebar } from "./components/Sidebar";
import { AppsPage } from "./components/AppsPage";
import { DetailsPanel } from "./components/DetailsPanel";
import { AdminPage } from "./components/admin/AdminPage";
import { AdminPanel } from "./components/admin/AdminPanel";
import { useSearch } from "./components/search";
import { useSettingsPages, useShortcuts } from "./components/settings/pages";

export default function App() {
  return (
    <SettingsProvider>
      <ToastProvider>
        <Root />
      </ToastProvider>
    </SettingsProvider>
  );
}

// Signing in at Authentik (or in another bayfield.dev app) doesn't give this app a session by itself:
// when signed out, check once with Authentik without showing anything (prompt=none). Not again in this
// tab for a while, unless coming from another site (such as Authentik right after signing in there),
// and not after signing out here, until signing in again.
const SILENT_TRIED = "apps:silent-signin";
const SIGNED_OUT = "apps:signed-out";
const SILENT_EVERY = 10 * 60_000;

function trySilentSignIn(): boolean {
  try {
    const q = new URLSearchParams(location.search);
    if (q.has("signin") || q.has("signin_error") || localStorage.getItem(SIGNED_OUT)) return false;
    const fromElsewhere = !!document.referrer && new URL(document.referrer).origin !== location.origin;
    if (!fromElsewhere && Date.now() - Number(sessionStorage.getItem(SILENT_TRIED) ?? 0) < SILENT_EVERY) return false;
    sessionStorage.setItem(SILENT_TRIED, String(Date.now()));
  } catch {
    return false; // Without storage there's no way to avoid trying on every load.
  }
  location.replace(`/api/auth/oidc/start?silent=1&next=${encodeURIComponent(location.pathname + location.search)}`);
  return true;
}

const rememberSignedOut = (out: boolean) => {
  try {
    if (out) localStorage.setItem(SIGNED_OUT, "1");
    else localStorage.removeItem(SIGNED_OUT);
  } catch {
    /* ignore */
  }
};

function Root() {
  const [me, setMe] = useState<Me | null | undefined>(undefined);

  const loadMe = useCallback(() => {
    api<Me>("/auth/me").then(
      (m) => {
        rememberSignedOut(false);
        setMe(m);
      },
      () => {
        if (!trySilentSignIn()) setMe(null);
      },
    );
  }, []);

  useEffect(loadMe, [loadMe]);

  // Any API call answering 401 means the session ended (expired, account deactivated).
  useEffect(() => {
    const onSignedOut = () => setMe(null);
    window.addEventListener(SIGNED_OUT_EVENT, onSignedOut);
    return () => window.removeEventListener(SIGNED_OUT_EVENT, onSignedOut);
  }, []);

  if (me === undefined) return <div className="splash" />;
  // Signed out still gets the hub: the public apps, and a way to sign in.
  return <Shell me={me} reloadMe={loadMe} onSignedOut={() => setMe(null)} />;
}

function Shell({ me, reloadMe, onSignedOut }: { me: Me | null; reloadMe: () => void; onSignedOut: () => void }) {
  const { t, settings } = useSettings();
  const toast = useToast();
  const router = useRouter();
  const favorites = useFavorites();
  const auth = useApi<AuthConfig>("/auth/config").data;
  const server = useApi<ServerInfo>("/server").data;
  // Keyed by who is signed in, so signing in or out never shows the previous list.
  const appsPath = `/apps${me ? `?u=${encodeURIComponent(me.username)}` : ""}`;
  const appsReq = useApi<AppList>(appsPath);

  // Set by the server when sign-in fails (it redirects back with ?signin_error=…). ?settings=… (after
  // confirming a sign-in) is opened by the shell.
  useEffect(() => {
    const q = new URLSearchParams(location.search);
    const error = q.get("signin_error");
    if (error) toast(error, "error");
    if (error || q.has("signin")) router.setQuery({ signin_error: undefined, signin: undefined }, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const apps = appsReq.data?.apps;
  const selected = router.query.app;

  const targetOf = useCallback(
    (app: AppItem) => (settings.openIn === "new" || (settings.openIn === "app" && app.newTab) ? ("_blank" as const) : undefined),
    [settings.openIn],
  );
  const launch = useCallback(
    (app: AppItem) => {
      recordOpened(app.id);
      if (targetOf(app)) window.open(app.url, "_blank", "noopener");
      else location.href = app.url;
    },
    [targetOf],
  );
  const signIn = useCallback(() => {
    rememberSignedOut(false);
    if (auth?.oidc) location.href = `/api/auth/oidc/start?next=${encodeURIComponent(location.pathname + location.search)}`;
    else if (auth?.dev) {
      void api("/auth/dev-login", { method: "POST" }).then(() => {
        invalidate("/apps");
        reloadMe();
      });
    }
  }, [auth, reloadMe]);
  const signOut = () => {
    // The Authentik session outlives this one: don't sign straight back in silently.
    rememberSignedOut(true);
    void api("/auth/logout", { method: "POST" }).finally(() => {
      invalidate();
      onSignedOut();
    });
  };

  const value: AppContextValue = {
    me,
    reloadMe,
    auth,
    server,
    apps,
    appsError: appsReq.error,
    appsLoading: appsReq.loading,
    refreshApps: () => {
      void api<AppList>("/apps?refresh=1").then(
        () => {
          invalidate("/apps");
          appsReq.reload();
        },
        (e: Error) => toast(e.message, "error"),
      );
    },
    route: router.route,
    query: router.query,
    navigate: router.navigate,
    setQuery: router.setQuery,
    targetOf,
    launch,
    select: (id) => router.setQuery({ app: id }, true),
    selectUser: (pk) => router.setQuery({ user: pk === undefined ? undefined : String(pk) }, true),
    signIn,
    signOut,
  };

  // Favorites 1–9, in starred order, among the apps this user can see.
  const favoriteApps = useMemo(
    () => favorites.ids.map((id) => apps?.find((a) => a.id === id)).filter((a): a is AppItem => !!a),
    [favorites.ids, apps],
  );

  // The admin pages are for superusers and ADMIN_GROUPS members only (the server checks too).
  const isAdminRoute = router.route.name === "admin";
  useEffect(() => {
    if (isAdminRoute && !me?.isAdmin) router.navigate({ name: "home" }, {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAdminRoute, me]);

  // A selected app that isn't in the list any more (signed out, access removed).
  useEffect(() => {
    if (selected && apps && !apps.some((a) => a.id === selected)) router.setQuery({ app: undefined }, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected, apps]);

  const search = useSearch(value);
  const shortcuts = useShortcuts(value, favoriteApps);
  const settingsPages = useSettingsPages(value, shortcuts);
  const admin = isAdminRoute && !!me?.isAdmin;
  // Something is open in the panel: an app, a user, or (on the access page) an app's people.
  const focus = !!(selected || router.query.user || (admin && router.query.slug));
  const clearFocus = () => router.setQuery({ app: undefined, user: undefined, slug: undefined }, true);

  return (
    <AppContext.Provider value={value}>
      <AppShell
        user={me && { id: me.username, name: me.name || me.username, email: me.email || null, avatar: me.avatar }}
        signIn={auth?.oidc || auth?.dev ? signIn : undefined}
        signOut={signOut}
        title={null}
        version={server?.version && server.version !== "dev" ? server.version : __APP_VERSION__}
        sidebar={<AppsSidebar favorites={favoriteApps} />}
        panel={admin ? <AdminPanel /> : <DetailsPanel />}
        panelFocus={focus}
        onPanelDismiss={clearFocus}
        search={search}
        searchPlaceholder={t("searchPlaceholder")}
        settings={settingsPages}
        shortcuts={shortcuts}
        location={router.route}
      >
        {admin ? <AdminPage /> : <AppsPage favorites={favoriteApps} />}
      </AppShell>
    </AppContext.Provider>
  );
}
