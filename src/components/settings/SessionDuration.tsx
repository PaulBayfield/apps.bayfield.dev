import { useState } from "react";
import { api } from "../../lib/api";
import { invalidate, useApi } from "../../lib/hooks";
import { useSettings } from "../../lib/settings";
import { useToast } from "../common";
import { Row } from "./common";

interface Duration {
  days: number;
  choices: number[];
  maxDays: number;
}

/** How long this device stays signed in without activity. */
export function SessionDuration() {
  const { t } = useSettings();
  const toast = useToast();
  const duration = useApi<Duration>("/account/session-duration");
  const [busy, setBusy] = useState(false);
  const d = duration.data;
  if (!d) return null;
  return (
    <section className="settings-rows">
      <Row label={t("sessionDuration")} hint={t("sessionDurationHint", { days: d.maxDays })}>
        <select
          value={d.days}
          disabled={busy}
          aria-label={t("sessionDuration")}
          onChange={async (e) => {
            setBusy(true);
            try {
              await api("/account/session-duration", { method: "PATCH", body: { days: Number(e.target.value) } });
              invalidate("/account/session-duration");
              duration.reload();
              toast(t("saved"));
            } catch (err) {
              toast((err as Error).message, "error");
            } finally {
              setBusy(false);
            }
          }}
        >
          {[...new Set([...d.choices, d.days])].sort((a, b) => a - b).map((n) => (
            <option key={n} value={n}>
              {t(n === 1 ? "sessionDay" : "sessionDays", { count: n })}
            </option>
          ))}
        </select>
      </Row>
    </section>
  );
}
