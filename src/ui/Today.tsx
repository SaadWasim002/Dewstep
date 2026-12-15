import { View } from "react-native";
import { Card, T, Tap, useTheme, s, Button, Ring } from "./design";
import { TaskList, section, type ScreenProps } from "./TaskList";
import { Platform, Linking } from "react-native";
import { clock } from "../domain/calendar";
import { agenda, totalWater, type Occurrence } from "../domain/planner";
import { LinearGradient } from "expo-linear-gradient";
import CalendarDays from "lucide-react-native/icons/calendar-days";
import Droplet from "lucide-react-native/icons/droplet";
import Undo2 from "lucide-react-native/icons/undo-2";
import SlidersHorizontal from "lucide-react-native/icons/sliders-horizontal";

function WaterCard({ p, today, edit, commit }: ScreenProps) {
  const c = useTheme();
  const water = totalWater(p, today);
  return (
    <Card style={{ backgroundColor: c.water, gap: 13 }}>
      <View style={[s.row, { gap: 6 }]}>
        <Tap
          label="Water settings"
          style={[s.row, s.fill, { minHeight: 46 }]}
          onPress={() => edit({ kind: "water" })}
        >
          <LinearGradient
            colors={["#66cbff", "#386ce6"]}
            style={[s.center, { width: 37, height: 42, borderRadius: 14 }]}
          >
            <Droplet color="#fff" size={23} />
          </LinearGradient>
          <View style={s.fill}>
            <View style={[s.row, { gap: 5 }]}>
              <T style={{ fontWeight: "700" }}>Water</T>
              <SlidersHorizontal size={13} color={c.soft} />
            </View>
            <T kind="meta">
              {water.toLocaleString("en-US")} /{" "}
              {p.water.target.toLocaleString("en-US")} ml
            </T>
          </View>
        </Tap>
        {water > 0 && (
          <Tap
            label="Undo last glass"
            style={{
              minHeight: 44,
              justifyContent: "center",
              paddingHorizontal: 7,
            }}
            onPress={() => {
              const drinks = p.drinks.slice();
              drinks.splice(drinks.map((d) => d.day).lastIndexOf(today), 1);
              commit({ ...p, drinks });
            }}
          >
            <Undo2 size={18} color={c.soft} />
          </Tap>
        )}
        <Tap
          label="Log water"
          style={[
            s.button,
            { backgroundColor: c.glass, paddingHorizontal: 12 },
          ]}
          onPress={() =>
            commit({
              ...p,
              drinks: [
                ...p.drinks,
                { day: today, ml: p.water.size, time: Date.now() },
              ],
            })
          }
        >
          <T style={{ fontWeight: "700", fontSize: 14, color: c.blue }}>
            + {p.water.size} ml
          </T>
        </Tap>
      </View>
      <View
        style={{
          height: 7,
          borderRadius: 8,
          overflow: "hidden",
          backgroundColor: c.tint,
        }}
      >
        <LinearGradient
          colors={["#356ee9", "#52c9f2"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={{
            width: (Math.min(water / p.water.target, 1) * 100 +
              "%") as `${number}%`,
            height: 7,
            borderRadius: 8,
          }}
        />
      </View>
      {(water >= p.water.target || p.water.paused === today) && (
        <T kind="meta">
          {water >= p.water.target
            ? "Target reached"
            : "Water reminders paused today"}
        </T>
      )}
    </Card>
  );
}

export function Today(props: ScreenProps & { now: Date; notice: string }) {
  const { p, today, add, edit, now, notice } = props;
  const c = useTheme();
  const rows = agenda(p, today),
    done = rows.filter((t) => t.done).length;
  const minutes = now.getHours() * 60 + now.getMinutes();
  const next =
    rows.find((r) => !r.done && r.at !== null && r.at + r.duration > minutes) ??
    rows.find((r) => !r.done);
  const backlog = p.rules
    .filter(
      (r) => !r.days.length && r.day < today && !p.done[r.id + "@" + r.day],
    )
    .flatMap((r) => agenda(p, r.day).filter((t) => t.rule === r))
    .sort((a, b) => a.day.localeCompare(b.day));
  const openTask = (item: Occurrence) =>
    edit({ kind: "task", item, day: item.day });
  const goal = next?.goal && p.goals.find((g) => g.id === next.goal);
  const linked = goal ? p.rules.filter((t) => t.goal === next?.goal) : [];
  const goalDone = linked.filter((r) => p.done[r.id + "@" + r.day]).length;
  const inProgress =
    next?.at != null && next.at <= minutes && next.at + next.duration > minutes;

  return (
    <>
      <Tap onPress={() => (next ? openTask(next) : add())}>
        <Card style={[s.between, { minHeight: 130 }]}>
          <View style={[s.fill, { gap: 6 }]}>
            <T kind="label">
              {next
                ? inProgress
                  ? "In progress"
                  : next.at === null
                    ? "Anytime"
                    : next.at < minutes
                      ? "Still open"
                      : "Up next"
                : rows.length
                  ? "All done"
                  : "Get started"}
            </T>
            <T kind="headline">
              {next?.title ??
                (rows.length ? "Your day is clear" : "Plan your first task")}
            </T>
            <T kind="meta">
              {next
                ? (next.at !== null
                    ? clock(next.at) + "  ·  " + next.duration + " min"
                    : "No time reserved") + (goal ? "  ·  " + goal.title : "")
                : rows.length
                  ? "Tap to add another task."
                  : "Pick a time or keep it flexible."}
            </T>
          </View>
          {rows.length ? (
            <Ring
              n={goal ? goalDone : done}
              total={goal ? linked.length : rows.length}
              label={goal ? "Goal" : "Today"}
            />
          ) : (
            <View
              style={[
                s.center,
                {
                  backgroundColor: c.tint,
                  width: 70,
                  height: 70,
                  borderRadius: 35,
                },
              ]}
            >
              <CalendarDays size={32} color={c.blue} />
            </View>
          )}
        </Card>
      </Tap>
      <View>
        {section("My tasks", done + " of " + rows.length + " done")}
        {rows.length ? (
          <TaskList
            {...props}
            items={[...rows].sort((a, b) => Number(a.done) - Number(b.done))}
          />
        ) : (
          <Card style={{ gap: 14 }}>
            <T kind="meta">
              Build a weekly routine or make room for a single task.
            </T>
            <Button text="Add a task" onPress={add} />
          </Card>
        )}
      </View>
      <WaterCard {...props} />
      {backlog.length > 0 && (
        <View>
          {section("Earlier tasks", "Still open")}
          <TaskList {...props} items={backlog} showDate />
        </View>
      )}
      {notice !== "" && (
        <View style={{ gap: 8 }}>
          <T kind="meta">{notice}</T>
          {Platform.OS !== "web" && notice.includes("settings") && (
            <Button
              text="Open settings"
              quiet
              onPress={() => void Linking.openSettings()}
            />
          )}
        </View>
      )}
    </>
  );
}
