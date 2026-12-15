import { View } from "react-native";
import { Card, T, Tap, useTheme, s, Button } from "./design";
import { TaskList, section, type ScreenProps } from "./TaskList";
import { addDays, shortDate, clock, week, weekday } from "../domain/calendar";
import { agenda, suggestions } from "../domain/planner";
import Plus from "lucide-react-native/icons/plus";
import ChevronLeft from "lucide-react-native/icons/chevron-left";
import ChevronRight from "lucide-react-native/icons/chevron-right";

export const names = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];
export const dateLabel = (d: string) => names[weekday(d)] + ", " + shortDate(d);
export function Schedule(
  props: ScreenProps & {
    selected: string;
    select: (day: string) => void;
    now: Date;
  },
) {
  const { p, today, edit, add, selected, select, now } = props;
  const c = useTheme(),
    date = selected,
    rows = agenda(p, date);
  const weekDays = week(selected);
  const open = suggestions(rows, date, 30, now);

  return (
    <>
      <Card style={{ gap: 10, padding: 10 }}>
        <View style={[s.between, { paddingHorizontal: 3 }]}>
          <Tap
            label="Previous week"
            style={s.circle}
            onPress={() => select(addDays(selected, -7))}
          >
            <ChevronLeft color={c.ink} />
          </Tap>
          <Tap
            style={[s.center, { minHeight: 44 }]}
            label="Jump to today"
            onPress={() => select(today)}
          >
            <T style={{ fontWeight: "700" }}>
              {shortDate(weekDays[0])} – {shortDate(weekDays[6])}
            </T>
            <T kind="meta" style={{ color: c.blue }}>
              Jump to today
            </T>
          </Tap>
          <Tap
            label="Next week"
            style={s.circle}
            onPress={() => select(addDays(selected, 7))}
          >
            <ChevronRight color={c.ink} />
          </Tap>
        </View>
        <View style={[s.row, { gap: 2 }]}>
          {weekDays.map((d, i) => (
            <Tap
              key={d}
              selected={d === selected}
              label={dateLabel(d)}
              onPress={() => select(d)}
              style={[
                s.fill,
                s.center,
                {
                  paddingVertical: 10,
                  gap: 4,
                  borderRadius: 20,
                  backgroundColor:
                    d === selected
                      ? c.blue
                      : d === today
                        ? c.tint
                        : "transparent",
                },
              ]}
            >
              <T
                kind="meta"
                style={{ color: d === selected ? c.active : c.soft }}
              >
                {names[i].slice(0, 2)}
              </T>
              <T
                style={{
                  fontWeight: "700",
                  color: d === selected ? c.active : c.ink,
                }}
              >
                {Number(d.slice(-2))}
              </T>
              <View
                style={{
                  width: 5,
                  height: 5,
                  borderRadius: 3,
                  backgroundColor: agenda(p, d).length
                    ? d === selected
                      ? c.active
                      : c.blue
                    : "transparent",
                }}
              />
            </Tap>
          ))}
        </View>
      </Card>
      <View>
        {section("Timetable", rows.length + " planned")}
        {rows.length ? (
          <TaskList {...props} items={rows} timetable />
        ) : (
          <Card style={{ gap: 14 }}>
            <T>Your timetable is open.</T>
            <Button text="Schedule a task" onPress={add} />
          </Card>
        )}
      </View>
      {open.length > 0 && (
        <View>
          {section("Free time", "30 min or longer")}
          <Card style={{ paddingVertical: 6 }}>
            {open.map((f) => (
              <Tap
                key={f.start}
                style={[s.between, { minHeight: 48 }]}
                onPress={() =>
                  edit({ kind: "task", day: date, start: f.start })
                }
              >
                <T>
                  {clock(f.start)} – {clock(f.end)}
                </T>
                <Plus color={c.blue} size={20} />
              </Tap>
            ))}
          </Card>
        </View>
      )}
    </>
  );
}
