import { View } from "react-native";
import { Card, T, Tap, useTheme, s, Checkbox } from "./design";
import { type Draft, type Commit } from "./Editor";
import { type Occurrence, type Plan, toggle } from "../domain/planner";
import { clock, shortDate } from "../domain/calendar";
import Bell from "lucide-react-native/icons/bell";
import Repeat2 from "lucide-react-native/icons/repeat-2";

export type ScreenProps = {
  p: Plan;
  today: string;
  commit: Commit;
  edit: (draft: Draft) => void;
  add: () => void;
};
export const section = (title: string, info: string) => (
  <View style={[s.between, { marginHorizontal: 4, marginBottom: 10 }]}>
    <T kind="section">{title}</T>
    <T kind="meta">{info}</T>
  </View>
);
export function TaskList({
  p,
  today,
  commit,
  edit,
  items,
  showDate = false,
  timetable = false,
}: ScreenProps & {
  items: Occurrence[];
  showDate?: boolean;
  timetable?: boolean;
}) {
  const c = useTheme();
  const openTask = (item: Occurrence) =>
    edit({ kind: "task", item, day: item.day });
  return (
    <Card style={{ paddingVertical: 2, paddingHorizontal: 15 }}>
      {items.map((t, i) => (
        <View
          key={t.key}
          style={[
            s.row,
            {
              gap: 4,
              minHeight: 60,
              borderTopWidth: i ? 1 : 0,
              borderTopColor: c.line,
            },
          ]}
        >
          <Checkbox
            name={t.title}
            done={t.done}
            onPress={() => commit(toggle(p, t.key, today))}
          />
          <Tap
            onPress={() => openTask(t)}
            style={[s.fill, s.between, { minHeight: 54, paddingVertical: 8 }]}
          >
            <View style={s.fill}>
              <T
                style={
                  t.done
                    ? { textDecorationLine: "line-through", color: c.soft }
                    : undefined
                }
              >
                {t.title}
              </T>
              {timetable && t.at !== null && (
                <T kind="meta">
                  {t.duration} min · until {clock(t.at + t.duration)}
                </T>
              )}
            </View>
            <View style={[s.row, { gap: 4 }]}>
              {!!t.rule.days.length && <Repeat2 size={14} color={c.soft} />}
              {t.lead !== null && <Bell size={13} color={c.soft} />}
              <T kind="meta">
                {showDate
                  ? shortDate(t.day)
                  : t.at === null
                    ? "Anytime"
                    : clock(t.at)}
              </T>
            </View>
          </Tap>
        </View>
      ))}
    </Card>
  );
}
