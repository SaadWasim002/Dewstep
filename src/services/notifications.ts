import * as N from "expo-notifications";
import { Platform } from "react-native";
import { reminders, diffAlerts } from "../domain/reminders";
import { type Plan } from "../domain/planner";
import { shortDate, localDay } from "../domain/calendar";

N.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});
const channelId = "dewstep";
async function update(plan: Plan, ask: boolean) {
  const desired = reminders(plan, new Date());
  if (Platform.OS === "android" && desired.length) {
    await N.setNotificationChannelAsync(channelId, {
      name: "Planner reminders",
      importance: N.AndroidImportance.HIGH,
    });
  }
  let allowed = true;
  if (desired.length) {
    let access = await N.getPermissionsAsync();
    if (ask && !access.granted && access.canAskAgain)
      access = await N.requestPermissionsAsync();
    allowed = access.granted;
  }
  const scheduled = (await N.getAllScheduledNotificationsAsync()).map(
    ({ identifier, content }) => ({
      id: identifier,
      time: Number(content.data?.when),
      title: content.title ?? "",
      body: content.body ?? "",
    }),
  );
  const changes = diffAlerts(scheduled, allowed ? desired : []);
  for (const alert of changes.remove)
    await N.cancelScheduledNotificationAsync(alert.id);
  if (!allowed)
    return "Notifications are off. Open settings to allow reminders.";
  for (const alert of changes.add) {
    if (alert.time <= Date.now()) continue;
    await N.scheduleNotificationAsync({
      identifier: alert.id,
      content: {
        title: alert.title,
        body: alert.body,
        sound: "default",
        data: { when: alert.time },
      },
      trigger: {
        type: N.SchedulableTriggerInputTypes.DATE,
        date: new Date(alert.time),
        channelId,
      },
    });
  }
  const last = desired.at(-1);
  return last
    ? "Last queued reminder · " + shortDate(localDay(new Date(last.time)))
    : "";
}
// Serialize OS updates so a slow permission dialog cannot restore stale alerts.
let chain = Promise.resolve("");
export function sync(plan: Plan, ask: boolean): Promise<string> {
  chain = chain
    .then(() => update(plan, ask))
    .catch(() => "Could not refresh alerts. Reopen Dewstep to retry.");
  return chain;
}
