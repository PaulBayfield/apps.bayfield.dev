// Apps' own settings rows.

import { Row, Select, Switch } from "@paulbayfield/ui";
import { useSettings } from "../../lib/settings";

/** Apps' rows on the shared Preferences page: where apps open, and descriptions on the cards. */
export function AppsPreferences() {
  const { t, settings, update } = useSettings();
  return (
    <section className="settings-rows">
      <Row label={t("openApps")} hint={t("openAppsHint")}>
        <Select
          label={t("openApps")}
          value={settings.openIn}
          onChange={(openIn) => update({ openIn })}
          options={[
            ["app", t("openAsSet")],
            ["new", t("openNewTab")],
            ["same", t("openSameTab")],
          ]}
        />
      </Row>
      <Row label={t("showDescriptions")} hint={t("showDescriptionsHint")}>
        <Switch checked={settings.descriptions} onChange={(on) => update({ descriptions: on })} label={t("showDescriptions")} />
      </Row>
    </section>
  );
}
