import { View } from "react-native";
import { Card, T, useTheme, s } from "./design";
import { TaskList, section, type ScreenProps } from "./TaskList";
import { addDays, shortDate, weekday } from "../domain/calendar";
import { agenda, totalWater } from "../domain/planner";
import { names } from "./Schedule";
export function Review(props: ScreenProps) {
  const { p, today } = props;
  const c = useTheme();
  const rows = agenda(p, today),
    done = rows.filter((t) => t.done).length;
  const lastWeek = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6));
  const counts = lastWeek.map(
    (d) => Object.values(p.done).filter((when) => when === d).length,
  );
  const completed = counts.reduce((a, b) => a + b, 0);
  const water = totalWater(p, today);

  return (
    <>
      <Card style={{ gap: 10 }}>
        <T kind="label">Last seven days</T>
        <T kind="headline">
          {completed} {completed === 1 ? "task" : "tasks"} completed
        </T>
        <View style={[s.row, { alignItems: "flex-end", marginTop: 20 }]}>
          {lastWeek.map((day, i) => (
            <View key={day} style={[s.fill, s.center, { gap: 6 }]}>
              <T kind="meta">{counts[i]}</T>
              <View
                style={{
                  height: Math.max(
                    4,
                    (100 * counts[i]) / Math.max(1, ...counts),
                  ),
                  width: "86%",
                  borderRadius: 7,
                  backgroundColor: i === 6 ? c.blue : "#88a2f6",
                }}
              />
              <T kind="meta">{names[weekday(day)].slice(0, 3)}</T>
            </View>
          ))}
        </View>
      </Card>
      <View>
        {section("Today", shortDate(today))}
        <Card style={{ gap: 20 }}>
          <View style={s.between}>
            <T>Tasks done</T>
            <T>
              {done} of {rows.length}
            </T>
          </View>
          <View style={s.between}>
            <T>Water logged</T>
            <T>{water} ml</T>
          </View>
        </Card>
      </View>
      <View>
        {section("Still open", "Last 7 days")}
        {(() => {
          const left = lastWeek
            .flatMap((d) => agenda(p, d))
            .filter((t) => !t.done);
          return left.length ? (
            <TaskList {...props} items={left} showDate />
          ) : (
            <Card>
              <T>All caught up.</T>
            </Card>
          );
        })()}
      </View>
    </>
  );
}
