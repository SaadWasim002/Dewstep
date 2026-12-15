import React, { useEffect, useState, useRef } from "react";
import { AppState, View, ScrollView } from "react-native";
import { StatusBar } from "expo-status-bar";
import {
  SafeAreaProvider,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import Sun from "lucide-react-native/icons/sun";
import CalendarDays from "lucide-react-native/icons/calendar-days";
import Target from "lucide-react-native/icons/target";
import ChartNoAxesColumn from "lucide-react-native/icons/chart-no-axes-column";
import Plus from "lucide-react-native/icons/plus";
import {
  Design,
  useTheme,
  T,
  Card,
  Sky,
  Button,
  Tap,
  Frost,
  s,
} from "./ui/design";
import Editor, { type Draft, type Commit } from "./ui/Editor";
import { localDay, addDays, shortDate } from "./domain/calendar";
import { agenda, suggestions, type Plan } from "./domain/planner";
import { Today } from "./ui/Today";
import { Schedule, dateLabel } from "./ui/Schedule";
import { Goals } from "./ui/Goals";
import { Review } from "./ui/Review";
import { load, save } from "./services/storage";
import { sync } from "./services/notifications";

const tabs = [
  ["Today", Sun],
  ["Schedule", CalendarDays],
  ["Goals", Target],
  ["Review", ChartNoAxesColumn],
] as const;
function initial() {
  try {
    return load();
  } catch {
    return null;
  }
}
export default function App() {
  const [initialPlan, retry] = useState(initial);
  return (
    <SafeAreaProvider>
      <Design>
        {initialPlan ? (
          <Planner initialPlan={initialPlan} />
        ) : (
          <View style={[s.fill, s.center, { padding: 25, gap: 16 }]}>
            <T>
              Could not open your planner. Your data has been left untouched.
            </T>
            <Button text="Try again" onPress={() => retry(initial())} />
          </View>
        )}
      </Design>
    </SafeAreaProvider>
  );
}
function Planner({ initialPlan }: { initialPlan: Plan }) {
  const safe = useSafeAreaInsets(),
    c = useTheme();
  const [p, setPlan] = useState(initialPlan);
  const [now, setNow] = useState(() => new Date());
  const today = localDay(now);
  const [tab, setTab] = useState(0);
  const [selected, select] = useState(today);
  const [draft, edit] = useState<Draft>();
  const [warning, warn] = useState("");
  const [notice, setNotice] = useState("");
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const request = useRef(false);
  function go(i: number) {
    setTab(i);
    scroll.current?.scrollTo({ y: 0, animated: false });
  }
  const commit: Commit = (next, ask = false, focus) => {
    try {
      save(next);
    } catch {
      const msg = "Storage is unavailable. Changes were not saved.";
      if (draft) throw Error(msg);
      warn(msg);
      return;
    }
    warn("");
    request.current = ask;
    setPlan(next);
    edit(undefined);
    if (focus && (tab === 1 || (tab === 0 && focus !== today))) {
      select(focus);
      go(1);
    }
  };
  useEffect(() => {
    let active = true;
    function refresh(ask = false) {
      sync(p, ask).then((status) => {
        if (active) setNotice(status);
      });
    }
    refresh(request.current);
    request.current = false;
    const timer = setInterval(() => setNow(new Date()), 30000);
    const listener = AppState.addEventListener("change", (state) => {
      if (state === "active") {
        setNow(new Date());
        refresh();
      }
    });
    return () => {
      active = false;
      clearInterval(timer);
      listener.remove();
    };
  }, [p, today]);
  const date = tab === 1 ? selected : today;
  const open = tab === 1 ? suggestions(agenda(p, date), date, 30, now) : [];
  const add = () =>
    edit(
      tab === 2
        ? { kind: "goal" }
        : {
            kind: "task",
            day: date,
            start: tab === 1 ? open[0]?.start : undefined,
          },
    );
  const screenProps = { p, today, commit, edit, add };
  const subtitle = [
    dateLabel(today),
    dateLabel(selected),
    "One step at a time",
    shortDate(addDays(today, -6)) + " – " + shortDate(today),
  ][tab];
  return (
    <View
      style={[
        s.fill,
        {
          backgroundColor: c.dark ? "#080e1d" : "#e0eafd",
          alignItems: "center",
        },
      ]}
    >
      <StatusBar style={c.dark ? "light" : "dark"} />
      <View
        style={[
          s.fill,
          {
            width: "100%",
            maxWidth: 540,
            backgroundColor: c.paper,
            overflow: "hidden",
          },
        ]}
      >
        <Sky />
        <ScrollView
          ref={scroll}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{
            paddingTop: Math.max(safe.top, 35) + 14,
            paddingHorizontal: 18,
            paddingBottom: 120 + safe.bottom,
            gap: 18,
          }}
        >
          <View style={[s.between, { paddingHorizontal: 4 }]}>
            <View style={s.fill}>
              <T style={{ fontSize: 14, marginBottom: 3 }}>{subtitle}</T>
              <T kind="title">{tabs[tab][0]}</T>
            </View>
            {tab !== 3 && (
              <Tap
                label={tab === 2 ? "New goal" : "New task"}
                onPress={add}
                style={[
                  s.circle,
                  {
                    backgroundColor: c.glass,
                    borderColor: c.edge,
                    borderWidth: 1,
                  },
                ]}
              >
                <Plus size={24} color={c.ink} />
              </Tap>
            )}
          </View>
          {!!warning && (
            <Card>
              <T style={{ color: c.danger }}>{warning}</T>
            </Card>
          )}

          {tab === 0 && <Today {...screenProps} now={now} notice={notice} />}
          {tab === 1 && (
            <Schedule
              {...screenProps}
              selected={selected}
              select={select}
              now={now}
            />
          )}
          {tab === 2 && <Goals {...screenProps} />}
          {tab === 3 && <Review {...screenProps} />}
        </ScrollView>
        <View
          style={[
            s.row,
            {
              gap: 0,
              position: "absolute",
              bottom: Math.max(14, safe.bottom),
              left: 14,
              right: 14,
              padding: 5,
              borderRadius: 40,
              overflow: "hidden",
              borderWidth: 1,
              borderColor: c.edge,
              boxShadow: "0 4px 25px rgba(28,45,99,0.14)",
            },
          ]}
        >
          <Frost />
          {tabs.map(([name, Icon], i) => (
            <Tap
              label={name}
              key={name}
              selected={tab === i}
              onPress={() => go(i)}
              style={[
                s.fill,
                s.center,
                {
                  minHeight: 56,
                  backgroundColor: i === tab ? c.tint : "transparent",
                  borderRadius: 32,
                  gap: 3,
                },
              ]}
            >
              <Icon size={22} color={i === tab ? c.blue : c.ink} />
              <T
                style={{
                  fontSize: 11,
                  fontWeight: "600",
                  color: i === tab ? c.blue : c.ink,
                }}
              >
                {name}
              </T>
            </Tap>
          ))}
        </View>
        {draft && (
          <Editor
            draft={draft}
            plan={p}
            commit={commit}
            close={() => edit(undefined)}
          />
        )}
      </View>
    </View>
  );
}
