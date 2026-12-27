"use client";

import { useState } from "react";
import { useT } from "@/lib/i18n";
import Icon from "./Icon";

/** Asks to show a notification when the tanker sets off. */
export default function AlertsButton() {
  const t = useT();
  const [permission, setPermission] = useState(() =>
    typeof Notification === "undefined" ? "unsupported" : Notification.permission,
  );

  if (permission === "default") {
    return (
      <button
        type="button"
        onClick={async () => setPermission(await Notification.requestPermission())}
        className="btn btn-main mt-5 w-full"
      >
        <Icon name="alert" className="size-4.5" />
        {t("Alert me when it's coming")}
      </button>
    );
  }
  return (
    <p className="mt-5 rounded-xl bg-foam p-3 text-sm font-medium">
      {permission === "granted" && t("Alerts are on. Keep Qatra open to get them.")}
      {permission === "denied" && t("Notifications are blocked in your browser. Keep this screen open.")}
      {permission === "unsupported" && t("Keep Qatra open. This screen changes when your tanker sets off.")}
    </p>
  );
}
