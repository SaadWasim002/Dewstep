import { View } from "react-native";
import { Card, T, Tap, useTheme, s, Button, Ring } from "./design";
import { TaskList, type ScreenProps } from "./TaskList";
import { agenda } from "../domain/planner";
import Target from "lucide-react-native/icons/target";

export function Goals(props: ScreenProps) {
  const { p, today, edit, add } = props;
  const c = useTheme();
  return p.goals.length ? (
    p.goals.map((g) => {
      const steps = p.rules
        .filter((r) => r.goal === g.id)
        .flatMap((r) => agenda(p, r.day).filter((t) => t.rule === r));
      return (
        <View key={g.id} style={{ gap: 10 }}>
          <Tap
            label={"Edit goal " + g.title}
            onPress={() => edit({ kind: "goal", current: g })}
          >
            <Card style={s.between}>
              <View style={[s.fill, { gap: 6 }]}>
                <T kind="label">Goal</T>
                <T kind="headline">{g.title}</T>
                <T kind="meta">Edit goal</T>
              </View>
              <Ring
                n={steps.filter((t) => t.done).length}
                total={steps.length}
                label="Steps"
              />
            </Card>
          </Tap>
          {steps.length > 0 && <TaskList {...props} items={steps} showDate />}
          <Button
            quiet
            text="Add a step"
            onPress={() => edit({ kind: "task", day: today, goal: g.id })}
          />
        </View>
      );
    })
  ) : (
    <Card style={{ gap: 16 }}>
      <Target size={34} color={c.blue} />
      <T kind="headline">What matters to you?</T>
      <T kind="meta">
        Create a goal, then add small tasks to move it forward. Each completed
        step counts once.
      </T>
      <Button text="Create a goal" onPress={add} />
    </Card>
  );
}
