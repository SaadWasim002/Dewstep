import React, { useState, useEffect, useContext } from "react";
import {
  AccessibilityInfo,
  Platform,
  View,
  Text,
  Pressable,
  StyleSheet,
  useColorScheme,
  type ViewStyle,
  type TextStyle,
  type StyleProp,
} from "react-native";
import { BlurView } from "expo-blur";
import {
  GlassView,
  isLiquidGlassAvailable,
  isGlassEffectAPIAvailable,
} from "expo-glass-effect";
import { LinearGradient } from "expo-linear-gradient";
import Svg, {
  Circle,
  Path,
  Defs,
  Stop,
  RadialGradient,
} from "react-native-svg";
import Check from "lucide-react-native/icons/check";
const day = {
  dark: false,
  ink: "#152344",
  soft: "#485774",
  blue: "#3254cb",
  active: "#fff",
  paper: "#f2f6ff",
  glass: "#ffffffc9",
  panel: "#f8faff",
  tint: "#5474e619",
  line: "#56698728",
  edge: "#ffffffdd",
  danger: "#aa303d",
  water: "#d7efff",
};
const night = {
  dark: true,
  ink: "#f2f5ff",
  soft: "#bac9e4",
  blue: "#b2c5ff",
  active: "#102048",
  paper: "#0e1630",
  glass: "#1b2845df",
  panel: "#182544",
  tint: "#afc3ff21",
  line: "#ccdbff26",
  edge: "#c3d4ff31",
  danger: "#ffb4ba",
  water: "#233d67",
};
const Theme = React.createContext({ ...day, opaque: false });
export const useTheme = () => useContext(Theme);
type Children = { children: React.ReactNode };
export function Design({ children }: Children) {
  const dark = useColorScheme() === "dark";
  const [opaque, setOpaque] = useState(false);
  useEffect(() => {
    if (Platform.OS !== "ios") return;
    AccessibilityInfo.isReduceTransparencyEnabled().then(setOpaque);
    const sub = AccessibilityInfo.addEventListener(
      "reduceTransparencyChanged",
      setOpaque,
    );
    return () => sub.remove();
  }, []);
  return (
    <Theme.Provider value={{ ...(dark ? night : day), opaque }}>
      {children}
    </Theme.Provider>
  );
}
export const s = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 10 },
  between: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  wrap: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 8,
  },
  fill: { flex: 1, minWidth: 0 },
  center: { alignItems: "center", justifyContent: "center" },
  card: {
    borderRadius: 26,
    borderWidth: 1,
    padding: 17,
    boxShadow: "0px 6px 20px rgba(32,54,115,0.10)",
  },
  button: {
    minHeight: 46,
    paddingHorizontal: 16,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 7,
  },
  circle: {
    height: 46,
    width: 46,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 24,
  },
  input: {
    minHeight: 48,
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 14,
    fontSize: 16,
  },
});
const typography = StyleSheet.create({
  title: { fontSize: 36, fontWeight: "800", letterSpacing: -1.45 },
  headline: { fontSize: 22, fontWeight: "700", letterSpacing: -0.65 },
  section: { fontSize: 18, fontWeight: "700", letterSpacing: -0.4 },
  body: { fontSize: 15, fontWeight: "500", letterSpacing: -0.18 },
  meta: { fontSize: 13, fontWeight: "500", lineHeight: 19 },
  label: {
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 1.25,
    textTransform: "uppercase",
  },
});
export function T({
  kind = "body",
  children,
  style,
}: Children & {
  kind?: keyof typeof typography;
  style?: StyleProp<TextStyle>;
}) {
  const c = useTheme();
  return (
    <Text
      style={[
        typography[kind],
        { color: kind === "meta" ? c.soft : kind === "label" ? c.blue : c.ink },
        style,
      ]}
    >
      {children}
    </Text>
  );
}
export function Tap({
  children,
  onPress,
  label,
  style,
  selected,
}: Children & {
  onPress: () => void;
  label?: string;
  style?: StyleProp<ViewStyle>;
  selected?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [style, pressed && { opacity: 0.62 }]}
    >
      {children}
    </Pressable>
  );
}
export function Button({
  text,
  onPress,
  quiet = false,
  danger = false,
}: {
  text: string;
  onPress: () => void;
  quiet?: boolean;
  danger?: boolean;
}) {
  const c = useTheme();
  return (
    <Tap
      onPress={onPress}
      style={[s.button, { backgroundColor: quiet ? c.tint : c.blue }]}
    >
      <T
        style={{
          fontWeight: "700",
          color: danger ? c.danger : quiet ? c.blue : c.active,
        }}
      >
        {text}
      </T>
    </Tap>
  );
}
export function Card({
  children,
  style,
}: Children & { style?: StyleProp<ViewStyle> }) {
  const c = useTheme();
  return (
    <View
      style={[
        s.card,
        { backgroundColor: c.opaque ? c.panel : c.glass, borderColor: c.edge },
        style,
      ]}
    >
      {children}
    </View>
  );
}
export function Frost() {
  const c = useTheme();
  if (c.opaque)
    return (
      <View style={[StyleSheet.absoluteFill, { backgroundColor: c.panel }]} />
    );
  if (
    Platform.OS === "ios" &&
    isGlassEffectAPIAvailable() &&
    isLiquidGlassAvailable()
  )
    return <GlassView style={StyleSheet.absoluteFill} />;
  if (Platform.OS === "ios" || Platform.OS === "web")
    return (
      <BlurView
        tint={c.dark ? "dark" : "light"}
        intensity={68}
        style={[StyleSheet.absoluteFill, { backgroundColor: c.glass }]}
      />
    );
  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: c.panel }]} />
  );
}
export function Sky() {
  const { dark, paper } = useTheme();
  return (
    <LinearGradient
      pointerEvents="none"
      colors={
        dark
          ? ["#102456", "#454a92", "#866287", paper]
          : ["#93baff", "#cddafb", "#ffe2d0", paper]
      }
      locations={[0, 0.26, 0.39, 1]}
      style={{ position: "absolute", top: 0, width: "100%", height: 490 }}
    >
      <Svg
        width="100%"
        height={490}
        viewBox="0 0 380 490"
        preserveAspectRatio="none"
      >
        <Defs>
          <RadialGradient id="halo">
            <Stop offset="0%" stopColor="#fff9e5" />
            <Stop offset="100%" stopColor="#ffca9d" stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Circle cx="271" cy="138" r="127" fill="url(#halo)" />
        <Circle cx="271" cy="138" r="44" fill="#fff9e4" />
        <Path
          fill={dark ? "#485399" : "#acb9ed"}
          d="M0 154Q50 151 132 198Q189 230 250 175T380 108V490H0Z"
        />
        <Path
          fill={dark ? "#2c407d" : "#8a9de2"}
          d="M0 116Q54 125 130 192T290 198T380 160V490H0Z"
        />
        <Path
          fill={dark ? "#233664" : "#7897e4"}
          d="M0 193Q40 159 120 217T290 229T380 205V490H0Z"
        />
        <Path
          fill="white"
          d="M207 54l1 5 5 1-5 1-1 5-1-5-5-1 5-1Z M305 35a1.4 1.4 0 1 0 .1 0Z M170 95a1.2 1.2 0 1 0 .1 0Z"
        />
      </Svg>
      <LinearGradient
        colors={[paper + "00", paper]}
        style={{ position: "absolute", width: "100%", top: 114, bottom: 0 }}
      />
    </LinearGradient>
  );
}
export function Ring({
  n,
  total,
  label,
}: {
  n: number;
  total: number;
  label: string;
}) {
  const c = useTheme();
  return (
    <View style={[s.center, { width: 80, height: 80 }]}>
      <Svg width={80} height={80} style={StyleSheet.absoluteFill}>
        <Circle
          cx={40}
          cy={40}
          r={35}
          fill="none"
          stroke={c.tint}
          strokeWidth={6}
        />
        {n > 0 && (
          <Circle
            cx={40}
            cy={40}
            r={35}
            fill="none"
            stroke={c.blue}
            strokeWidth={6}
            strokeLinecap="round"
            strokeDasharray={[(220 * n) / Math.max(total, 1), 221]}
            rotation={-90}
            origin="40,40"
          />
        )}
      </Svg>
      <T kind="section">
        {n}/{total}
      </T>
      <T kind="meta" style={{ fontSize: 11 }}>
        {label}
      </T>
    </View>
  );
}
export function Checkbox({
  done,
  name,
  onPress,
}: {
  done: boolean;
  name: string;
  onPress: () => void;
}) {
  const c = useTheme();
  return (
    <Tap
      label={(done ? "Reopen " : "Complete ") + name}
      onPress={onPress}
      style={[s.circle, { marginLeft: -10 }]}
    >
      <View
        style={[
          s.center,
          {
            height: 24,
            width: 24,
            borderRadius: 12,
            borderColor: done ? c.blue : c.soft,
            borderWidth: 1.5,
            backgroundColor: done ? c.blue : "transparent",
          },
        ]}
      >
        {done && <Check size={16} color={c.active} strokeWidth={3} />}
      </View>
    </Tap>
  );
}
