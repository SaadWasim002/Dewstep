import { pad, localTime } from "../domain/calendar";
import { useTheme } from "./design";
import type { PickerProps } from "./Picker";
export function Picker({ label, day, time, onPick }: PickerProps) {
  const c = useTheme();
  return (
    <input
      aria-label={label}
      type={time === undefined ? "date" : "time"}
      style={{
        minHeight: 46,
        fontSize: 16,
        fontFamily: "inherit",
        padding: "0 10px",
        colorScheme: c.dark ? "dark" : "light",
        background: c.tint,
        color: c.ink,
        border: "none",
        borderRadius: 14,
        minWidth: 0,
        maxWidth: "100%",
      }}
      value={
        time === undefined
          ? day
          : pad(Math.floor(time / 60)) + ":" + pad(time % 60)
      }
      onChange={(e) => {
        const v = e.target.value;
        if (!v) return;
        if (time === undefined) onPick(localTime(v, 720));
        else {
          const [h, m] = v.split(":").map(Number);
          onPick(localTime(day, h * 60 + m));
        }
      }}
    />
  );
}
