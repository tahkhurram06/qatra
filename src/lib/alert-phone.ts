/** Buzzes the phone and, if the person allowed it, shows a notification. */
export async function alertPhone(title: string, body: string) {
  navigator.vibrate?.([400, 150, 400]);
  if (!("Notification" in window) || Notification.permission !== "granted") return;
  const options = { body, icon: "/icon.svg", tag: "qatra-tanker" };
  try {
    // Android only shows notifications through the offline worker.
    const worker = await navigator.serviceWorker?.getRegistration();
    if (worker) await worker.showNotification(title, options);
    else new Notification(title, options);
  } catch (error) {
    console.error(error);
  }
}
