import { useState } from "react";
import { Platform, View } from "react-native";
import DateTimePicker from "@react-native-community/datetimepicker";
import { localTime, clock } from "../domain/calendar";
import { Button } from "./design";
export type PickerProps = {
  label: string;
  day: string;
  time?: number;
  onPick: (value: Date) => void;
};
export function Picker({ label, day, time, onPick }: PickerProps) {
  const [open, setOpen] = useState(false);
  const value = localTime(day, time ?? 720);
  return (
    <View>
      <Button
        quiet
        text={label + "  ·  " + (time === undefined ? day : clock(time))}
        onPress={() => setOpen(!open)}
      />
      {open && (
        <DateTimePicker
          mode={time === undefined ? "date" : "time"}
          value={value}
          display={Platform.OS === "ios" ? "spinner" : "default"}
          onDismiss={() => setOpen(false)}
          onValueChange={(_, d) => {
            if (Platform.OS === "android") setOpen(false);
            onPick(d);
          }}
        />
      )}
    </View>
  );
}
