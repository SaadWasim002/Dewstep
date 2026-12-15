import { useState } from "react";
import {
  View,
  Modal,
  KeyboardAvoidingView,
  ScrollView,
  TextInput,
  Platform,
  Switch,
} from "react-native";
import X from "lucide-react-native/icons/x";
import { randomUUID } from "expo-crypto";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  addDays,
  clock,
  weekday,
  localDay,
  localTime,
} from "../domain/calendar";
import {
  type Occurrence,
  type Slot,
  type Plan,
  type Scope,
  insert,
  revise,
  agenda,
  suggestions,
} from "../domain/planner";
import { useTheme, T, Tap, Button, s } from "./design";
import { Picker } from "./Picker";

export type Draft =
  | {
      kind: "task";
      item?: Occurrence;
      day: string;
      start?: number;
      goal?: string;
    }
  | { kind: "water" }
  | { kind: "goal"; current?: Plan["goals"][number] };
export type Commit = (next: Plan, ask?: boolean, focus?: string) => void;
const names = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const minute = (d: Date) => d.getHours() * 60 + d.getMinutes();

function Choice({
  text,
  active,
  onPress,
}: {
  text: string;
  active: boolean;
  onPress: () => void;
}) {
  const c = useTheme();
  return (
    <Tap
      selected={active}
      style={[
        s.button,
        {
          backgroundColor: active ? c.blue : c.tint,
          paddingHorizontal: 12,
          minHeight: 44,
        },
      ]}
      onPress={onPress}
    >
      <T style={{ color: active ? c.active : c.blue, fontSize: 14 }}>{text}</T>
    </Tap>
  );
}

type Props = { plan: Plan; draft: Draft; commit: Commit; close: () => void };
export default function Editor({ plan, draft, commit, close }: Props) {
  const c = useTheme(),
    safe = useSafeAreaInsets();
  const task = draft.kind === "task" ? draft : undefined,
    item = task?.item;
  const recurring = !!item?.rule.days.length;
  const current = draft.kind === "goal" ? draft.current : undefined;
  const [title, setTitle] = useState(item?.title ?? current?.title ?? "");
  const [day, setDay] = useState(task?.day ?? localDay());
  const [at, setAt] = useState<number | null>(
    item ? item.at : (task?.start ?? null),
  );
  const [duration, setDuration] = useState(String(item?.duration ?? 30));
  const [lead, setLead] = useState<number | null>(item?.lead ?? null);
  const [goal, setGoal] = useState(item?.goal ?? task?.goal);
  const [days, setDays] = useState<number[]>(item?.rule.days ?? []);
  const [scope, setScope] = useState<Scope>("once");
  const [water, setWater] = useState(plan.water);
  const [error, setError] = useState("");
  const [removing, setRemoving] = useState(false);
  const free = suggestions(
    agenda(plan, day).filter((x) => x.key !== item?.key),
    day,
    Number(duration) || 30,
    new Date(),
  );
  const input = [
    s.input,
    { color: c.ink, borderColor: c.line, backgroundColor: c.tint },
  ];
  function submit(remove = false) {
    try {
      if (draft.kind === "water") {
        if (water.interval && water.from >= water.until)
          throw Error("Choose an end time after the start time.");
        commit({ ...plan, water }, !!water.interval);
      } else if (draft.kind === "goal") {
        if (remove && current) {
          commit({
            ...plan,
            goals: plan.goals.filter((g) => g.id !== current.id),
            rules: plan.rules.map((r) =>
              r.goal === current.id ? { ...r, goal: undefined } : r,
            ),
          });
          return;
        }
        if (!title.trim()) throw Error("Name your goal first.");
        commit({
          ...plan,
          goals: current
            ? plan.goals.map((g) =>
                g.id === current.id ? { ...g, title: title.trim() } : g,
              )
            : [...plan.goals, { id: randomUUID(), title: title.trim() }],
        });
      } else {
        const slot: Slot = {
          title: title.trim(),
          day,
          at,
          duration: at === null ? 30 : Number(duration),
          lead: at === null ? null : lead,
          goal,
        };
        const next = item
          ? revise(plan, item, remove ? null : slot, scope)
          : insert(plan, { ...slot, id: randomUUID(), days });
        const scheduled =
          days.length && !item
            ? days.map((d) => (d - weekday(day) + 7) % 7)
            : [0];
        commit(
          next,
          !remove && slot.lead !== null,
          remove ? undefined : addDays(day, Math.min(...scheduled)),
        );
      }
    } catch (e) {
      setError((e as Error).message);
    }
  }
  const label = item
    ? "Edit task"
    : task
      ? "New task"
      : draft.kind === "water"
        ? "Water settings"
        : current
          ? "Edit goal"
          : "New goal";
  return (
    <Modal visible transparent animationType="slide" onRequestClose={close}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={{
          flex: 1,
          justifyContent: "flex-end",
          backgroundColor: "#0c183e66",
          alignItems: "center",
          paddingTop: safe.top + 15,
        }}
      >
        <View
          style={{
            maxHeight: "100%",
            width: "100%",
            maxWidth: 540,
            borderTopLeftRadius: 32,
            borderTopRightRadius: 32,
            backgroundColor: c.panel,
            paddingBottom: Math.max(20, safe.bottom),
          }}
        >
          <View
            style={[
              s.between,
              { paddingHorizontal: 22, paddingTop: 14, paddingBottom: 8 },
            ]}
          >
            <T kind="headline">{label}</T>
            <Tap style={s.circle} label="Close" onPress={close}>
              <X color={c.ink} />
            </Tap>
          </View>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{
              gap: 13,
              paddingHorizontal: 22,
              paddingBottom: 12,
            }}
          >
            {draft.kind !== "water" && (
              <TextInput
                style={input}
                accessibilityLabel="Title"
                maxLength={90}
                value={title}
                onChangeText={setTitle}
                placeholder={
                  task ? "What needs doing?" : "What do you want to achieve?"
                }
                placeholderTextColor={c.soft}
              />
            )}
            {task && (
              <>
                {recurring && (
                  <View style={s.wrap}>
                    {(["once", "future"] as const).map((k) => (
                      <Choice
                        key={k}
                        text={
                          k === "once" ? "Only this one" : "This and future"
                        }
                        active={scope === k}
                        onPress={() => {
                          setScope(k);
                          if (k === "future") setDay(item!.origin);
                          setRemoving(false);
                        }}
                      />
                    ))}
                  </View>
                )}
                <T kind="label">
                  {days.length && !item ? "Start date" : "Day"}
                </T>
                {scope === "future" ? (
                  <T>
                    {day} · {days.map((d) => names[d]).join(", ")}
                  </T>
                ) : (
                  <Picker
                    label="Date"
                    day={day}
                    onPick={(d) => setDay(localDay(d))}
                  />
                )}
                <View style={s.between}>
                  <T>Reserve a time block</T>
                  <Switch
                    accessibilityLabel="Reserve a time block"
                    value={at !== null}
                    onValueChange={(v) =>
                      setAt(v ? (free[0]?.start ?? 540) : null)
                    }
                  />
                </View>
                {at !== null && (
                  <>
                    <View style={s.wrap}>
                      <Picker
                        label="Start"
                        day={day}
                        time={at}
                        onPick={(d) => setAt(minute(d))}
                      />
                      <TextInput
                        accessibilityLabel="Duration in minutes"
                        keyboardType="number-pad"
                        maxLength={4}
                        value={duration}
                        style={[input, { width: 79 }]}
                        onChangeText={setDuration}
                      />
                      <T kind="meta">min</T>
                    </View>
                    {free.length > 0 && (
                      <>
                        <T kind="meta">Open times on this day</T>
                        <View style={s.wrap}>
                          {free.slice(0, 3).map((f) => (
                            <Choice
                              text={clock(f.start)}
                              active={at === f.start}
                              key={f.start}
                              onPress={() => setAt(f.start)}
                            />
                          ))}
                        </View>
                      </>
                    )}
                    <T kind="label">Reminder</T>
                    <View style={s.wrap}>
                      {[null, 0, 10, 30, 60].map((n) => (
                        <Choice
                          text={
                            n === null
                              ? "Off"
                              : n === 0
                                ? "At start"
                                : n + " min before"
                          }
                          active={lead === n}
                          key={String(n)}
                          onPress={() => setLead(n)}
                        />
                      ))}
                    </View>
                    {lead !== null &&
                      !days.length &&
                      +localTime(day, at) - lead * 60000 <= Date.now() && (
                        <T kind="meta" style={{ color: c.danger }}>
                          This alert time has passed. Choose a later time to
                          receive it.
                        </T>
                      )}
                  </>
                )}
                {!item && (
                  <>
                    <T kind="label">Repeat</T>
                    <View style={s.wrap}>
                      <Choice
                        text="Once"
                        active={!days.length}
                        onPress={() => setDays([])}
                      />
                      <Choice
                        text="Daily"
                        active={days.length === 7}
                        onPress={() => {
                          setDays([0, 1, 2, 3, 4, 5, 6]);
                          setGoal(undefined);
                        }}
                      />
                      <Choice
                        text="Weekdays"
                        active={days.length === 5 && days.every((d) => d < 5)}
                        onPress={() => {
                          setDays([0, 1, 2, 3, 4]);
                          setGoal(undefined);
                        }}
                      />
                    </View>
                    <View style={s.wrap}>
                      {names.map((name, d) => (
                        <Choice
                          key={name}
                          text={name}
                          active={days.includes(d)}
                          onPress={() => {
                            setGoal(undefined);
                            setDays(
                              days.includes(d)
                                ? days.filter((w) => w !== d)
                                : [...days, d].sort(),
                            );
                          }}
                        />
                      ))}
                    </View>
                    <T kind="meta">
                      Pick days to repeat weekly, or choose Once.
                    </T>
                  </>
                )}
                {!days.length && plan.goals.length > 0 && (
                  <>
                    <T kind="label">Goal</T>
                    <View style={s.wrap}>
                      <Choice
                        text="None"
                        active={!goal}
                        onPress={() => setGoal(undefined)}
                      />
                      {plan.goals.map((g) => (
                        <Choice
                          key={g.id}
                          text={g.title}
                          active={goal === g.id}
                          onPress={() => setGoal(g.id)}
                        />
                      ))}
                    </View>
                  </>
                )}
              </>
            )}
            {draft.kind === "water" && (
              <>
                <T kind="label">Daily target</T>
                <View style={s.wrap}>
                  {[1000, 1500, 2000, 2500, 3000, 3500].map((target) => (
                    <Choice
                      key={target}
                      text={target + " ml"}
                      active={target === water.target}
                      onPress={() => setWater({ ...water, target })}
                    />
                  ))}
                </View>
                <T kind="label">One glass</T>
                <View style={s.wrap}>
                  {[150, 200, 250, 300, 500].map((size) => (
                    <Choice
                      key={size}
                      text={size + " ml"}
                      active={size === water.size}
                      onPress={() => setWater({ ...water, size })}
                    />
                  ))}
                </View>
                <T kind="label">Remind me every</T>
                <View style={s.wrap}>
                  {[0, 60, 90, 120, 180].map((interval) => (
                    <Choice
                      key={interval}
                      text={interval ? interval + " min" : "Off"}
                      active={interval === water.interval}
                      onPress={() => setWater({ ...water, interval })}
                    />
                  ))}
                </View>
                {!!water.interval && (
                  <>
                    <T kind="meta">
                      Start at the first time and stop before the second.
                    </T>
                    <View style={s.wrap}>
                      <Picker
                        day={day}
                        time={water.from}
                        label="From"
                        onPick={(d) => setWater({ ...water, from: minute(d) })}
                      />
                      <Picker
                        day={day}
                        time={water.until}
                        label="Until"
                        onPick={(d) => setWater({ ...water, until: minute(d) })}
                      />
                    </View>
                    <View style={s.between}>
                      <T>Pause today</T>
                      <Switch
                        accessibilityLabel="Pause today"
                        value={water.paused === day}
                        onValueChange={(v) =>
                          setWater({ ...water, paused: v ? day : undefined })
                        }
                      />
                    </View>
                  </>
                )}
              </>
            )}
          </ScrollView>
          <View style={{ paddingHorizontal: 22, gap: 8, paddingTop: 10 }}>
            {!!error && <T style={{ color: c.danger }}>{error}</T>}
            {removing ? (
              <>
                <T>
                  Delete{" "}
                  {current
                    ? "this goal and keep its tasks"
                    : scope === "future"
                      ? "this and future occurrences, including exceptions"
                      : "this task"}
                  ?
                </T>
                <Button
                  quiet
                  danger
                  text="Confirm deletion"
                  onPress={() => submit(true)}
                />
                <Button
                  quiet
                  text="Cancel"
                  onPress={() => setRemoving(false)}
                />
              </>
            ) : (
              <>
                <Button
                  text={
                    item || current || draft.kind === "water"
                      ? "Save changes"
                      : task
                        ? "Add task"
                        : "Create goal"
                  }
                  onPress={() => submit()}
                />
                {(item || current) && (
                  <Button
                    quiet
                    danger
                    text="Delete"
                    onPress={() => setRemoving(true)}
                  />
                )}
              </>
            )}
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
