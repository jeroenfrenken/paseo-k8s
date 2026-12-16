import { useMemo, useState, type ReactNode } from "react";
import { Modal, Pressable, ScrollView, Text, TextInput, View, type ViewStyle } from "react-native";
import { STATUS, withAlpha, type Tokens } from "./theme";

/** Small hover state helper; React Native Web fires these on pointer devices. */
export function useHover() {
  const [hovered, setHovered] = useState(false);
  return [
    hovered,
    { onHoverIn: () => setHovered(true), onHoverOut: () => setHovered(false) },
  ] as const;
}

export function Card({ tokens, style, children }: { tokens: Tokens; style?: ViewStyle; children: ReactNode }) {
  return (
    <View
      style={[
        {
          backgroundColor: tokens.raised,
          borderColor: tokens.border,
          borderWidth: 1,
          borderRadius: 12,
          padding: 16,
          gap: 12,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

export function Chip({
  label,
  selected,
  tokens,
  onPress,
  tone,
}: {
  label: string;
  selected: boolean;
  tokens: Tokens;
  onPress: () => void;
  tone?: string;
}) {
  const active = tone ?? tokens.accent;
  const [hovered, hoverProps] = useHover();
  return (
    <Pressable
      onPress={onPress}
      {...hoverProps}
      accessibilityRole="button"
      style={({ pressed }) => ({
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: 999,
        borderWidth: 1,
        cursor: "pointer",
        opacity: pressed ? 0.75 : 1,
        borderColor: selected ? active : tokens.border,
        backgroundColor: selected ? active : hovered ? tokens.rowHover : "transparent",
      })}
    >
      <Text
        style={{
          color: selected ? tokens.accentInk : hovered ? tokens.ink : tokens.muted,
          fontSize: 12,
          fontWeight: selected ? "600" : "400",
        }}
        numberOfLines={1}
      >
        {label}
      </Text>
    </Pressable>
  );
}

export function Button({
  label,
  tokens,
  onPress,
  tone = "default",
  disabled = false,
  style,
}: {
  label: string;
  tokens: Tokens;
  onPress: () => void;
  tone?: "default" | "primary" | "danger";
  disabled?: boolean;
  style?: ViewStyle;
}) {
  const [hovered, hoverProps] = useHover();
  const fill = tone === "primary" ? tokens.accent : tone === "danger" ? STATUS.critical : "transparent";
  const filled = tone !== "default";
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      {...hoverProps}
      accessibilityRole="button"
      style={({ pressed }) => [
        {
          paddingHorizontal: 12,
          paddingVertical: 7,
          minHeight: 30,
          borderRadius: 8,
          borderWidth: 1,
          alignItems: "center",
          justifyContent: "center",
          opacity: disabled ? 0.45 : pressed ? 0.75 : 1,
          cursor: disabled ? "auto" : "pointer",
          borderColor: filled ? fill : hovered ? withAlpha(tokens.ink, 0.22) : tokens.border,
          backgroundColor: filled ? fill : hovered ? tokens.rowHover : "transparent",
        },
        style,
      ]}
    >
      <Text
        style={{
          color: filled ? (tone === "danger" ? "#ffffff" : tokens.accentInk) : tokens.ink,
          fontSize: 12,
          fontWeight: "600",
        }}
      >
        {label}
      </Text>
    </Pressable>
  );
}

/** Compact icon or icon-and-label action for toolbars and rows. */
export function IconButton({
  glyph,
  label,
  accessibilityLabel,
  tokens,
  onPress,
  active = false,
}: {
  glyph: string;
  label?: string;
  accessibilityLabel?: string;
  tokens: Tokens;
  onPress: () => void;
  active?: boolean;
}) {
  const [hovered, hoverProps] = useHover();
  const color = active ? tokens.accent : hovered ? tokens.ink : tokens.muted;
  return (
    <Pressable
      onPress={onPress}
      {...hoverProps}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      style={({ pressed }) => ({
        minHeight: 28,
        minWidth: 28,
        paddingHorizontal: label ? 10 : 7,
        paddingVertical: 5,
        borderRadius: 7,
        borderWidth: 1,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 5,
        cursor: "pointer",
        opacity: pressed ? 0.75 : 1,
        borderColor: active ? withAlpha(tokens.accent, 0.45) : tokens.border,
        backgroundColor: active
          ? withAlpha(tokens.accent, 0.14)
          : hovered
            ? tokens.rowHover
            : "transparent",
      })}
    >
      <Text style={{ color, fontSize: 12, lineHeight: 15 }}>{glyph}</Text>
      {label ? (
        <Text style={{ color, fontSize: 12, fontWeight: active ? "600" : "500", lineHeight: 15 }}>
          {label}
        </Text>
      ) : null}
    </Pressable>
  );
}

export function SearchField({
  value,
  onChange,
  placeholder,
  tokens,
  style,
}: {
  value: string;
  onChange: (next: string) => void;
  placeholder: string;
  tokens: Tokens;
  style?: ViewStyle;
}) {
  const [focused, setFocused] = useState(false);
  return (
    <View
      style={[
        {
          flexDirection: "row",
          alignItems: "center",
          gap: 7,
          paddingHorizontal: 10,
          borderRadius: 8,
          borderWidth: 1,
          borderColor: focused ? withAlpha(tokens.accent, 0.6) : tokens.border,
          backgroundColor: focused ? tokens.surface : tokens.raised,
        },
        style,
      ]}
    >
      <Text style={{ color: focused ? tokens.accent : tokens.muted, fontSize: 13, lineHeight: 16 }}>⌕</Text>
      <TextInput
        value={value}
        onChangeText={onChange}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        placeholder={placeholder}
        placeholderTextColor={tokens.muted}
        autoCapitalize="none"
        autoCorrect={false}
        style={{ flex: 1, paddingVertical: 7, color: tokens.ink, fontSize: 12 }}
      />
      {value !== "" ? (
        <Pressable
          onPress={() => onChange("")}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Clear search"
          style={{ paddingHorizontal: 2, cursor: "pointer" }}
        >
          <Text style={{ color: tokens.muted, fontSize: 15, lineHeight: 16 }}>×</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

/** Fill carries severity; the track is the same hue, lightened. */
export function Meter({ ratio, color, height = 6 }: { ratio: number; color: string; height?: number }) {
  const clamped = Math.max(0, Math.min(1, Number.isFinite(ratio) ? ratio : 0));
  return (
    <View style={{ height, borderRadius: 999, backgroundColor: withAlpha(color, 0.18), overflow: "hidden" }}>
      <View
        style={{
          width: `${clamped * 100}%`,
          height: "100%",
          borderRadius: 999,
          backgroundColor: clamped === 0 ? "transparent" : color,
        }}
      />
    </View>
  );
}

export function StatTile({
  label,
  value,
  note,
  tone,
  tokens,
  compact = false,
}: {
  label: string;
  value: string;
  note?: string;
  tone?: string;
  tokens: Tokens;
  compact?: boolean;
}) {
  return (
    <View
      style={{
        flexGrow: 1,
        flexBasis: compact ? 48 : 108,
        minWidth: compact ? 48 : 108,
        borderRadius: 10,
        borderWidth: 1,
        borderColor: tokens.border,
        backgroundColor: tokens.raised,
        paddingHorizontal: compact ? 7 : 11,
        paddingVertical: compact ? 8 : 9,
        gap: 2,
      }}
    >
      <Text style={{ color: tokens.muted, fontSize: 11 }} numberOfLines={1}>
        {label}
      </Text>
      <Text
        style={{
          color: tone ?? tokens.ink,
          fontSize: compact ? 14 : 21,
          fontWeight: "600",
          letterSpacing: -0.2,
          fontVariant: ["tabular-nums"],
        }}
        numberOfLines={1}
      >
        {value}
      </Text>
      {note ? (
        <Text style={{ color: tokens.muted, fontSize: 11 }} numberOfLines={1}>
          {note}
        </Text>
      ) : null}
    </View>
  );
}

export type BannerTone = "critical" | "warning" | "success" | "info";

export function Banner({
  tone,
  title,
  lines,
  tokens,
  onDismiss,
}: {
  tone: BannerTone;
  title: string;
  lines: string[];
  tokens: Tokens;
  onDismiss?: () => void;
}) {
  const color =
    tone === "critical"
      ? STATUS.critical
      : tone === "warning"
        ? STATUS.warning
        : tone === "success"
          ? STATUS.good
          : tokens.accent;
  const glyph = tone === "critical" ? "■" : tone === "warning" ? "▲" : "●";
  return (
    <View
      style={{
        borderWidth: 1,
        borderColor: withAlpha(color, 0.4),
        backgroundColor: withAlpha(color, 0.08),
        borderRadius: 10,
        padding: 12,
        gap: 4,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 8 }}>
        <Text style={{ color, fontSize: 12, fontWeight: "600", flex: 1 }}>
          {glyph} {title}
        </Text>
        {onDismiss ? (
          <Pressable onPress={onDismiss} hitSlop={8} accessibilityRole="button" accessibilityLabel="Dismiss">
            <Text style={{ color: tokens.muted, fontSize: 14, lineHeight: 15 }}>×</Text>
          </Pressable>
        ) : null}
      </View>
      {lines.map((line) => (
        <Text key={line} style={{ color: tokens.muted, fontSize: 12, lineHeight: 17 }}>
          {line}
        </Text>
      ))}
    </View>
  );
}

export interface DropdownOption {
  value: string;
  label: string;
  detail?: string;
  /** Small coloured dot before the label, e.g. cluster health. */
  tone?: string;
}

/**
 * Select control. React Native has no native picker, and an absolutely
 * positioned popover would be clipped by the panes it opens inside, so this
 * uses a Modal sheet — which also behaves correctly on touch.
 */
export function Dropdown({
  value,
  options,
  onSelect,
  tokens,
  title,
  placeholder = "Select…",
  searchable = false,
  minWidth = 150,
  emphasis = false,
}: {
  value: string | null;
  options: DropdownOption[];
  onSelect: (value: string) => void;
  tokens: Tokens;
  title: string;
  placeholder?: string;
  searchable?: boolean;
  minWidth?: number;
  emphasis?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [hovered, hoverProps] = useHover();

  const selected = options.find((option) => option.value === value) ?? null;
  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (needle === "") return options;
    return options.filter((option) => `${option.label} ${option.detail ?? ""}`.toLowerCase().includes(needle));
  }, [options, query]);

  return (
    <>
      <Pressable
        onPress={() => {
          setQuery("");
          setOpen(true);
        }}
        {...hoverProps}
        accessibilityRole="button"
        accessibilityLabel={`${title}: ${selected?.label ?? placeholder}`}
        style={({ pressed }) => ({
          flexDirection: "row",
          alignItems: "center",
          gap: 7,
          minWidth,
          minHeight: emphasis ? 34 : 30,
          paddingHorizontal: 11,
          paddingVertical: emphasis ? 7 : 5,
          borderRadius: 8,
          borderWidth: 1,
          opacity: pressed ? 0.75 : 1,
          cursor: "pointer",
          borderColor: hovered ? withAlpha(tokens.ink, 0.22) : tokens.border,
          backgroundColor: hovered ? tokens.rowHover : tokens.raised,
        })}
      >
        {selected?.tone ? (
          <Text style={{ color: selected.tone, fontSize: 10, lineHeight: 13 }}>●</Text>
        ) : null}
        <Text
          style={{
            color: selected ? tokens.ink : tokens.muted,
            fontSize: emphasis ? 14 : 12,
            fontWeight: emphasis ? "600" : "500",
            flex: 1,
          }}
          numberOfLines={1}
        >
          {selected?.label ?? placeholder}
        </Text>
        <Text style={{ color: tokens.muted, fontSize: 10 }}>▾</Text>
      </Pressable>

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable
          onPress={() => setOpen(false)}
          style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.38)", alignItems: "center", justifyContent: "center", padding: 24 }}
        >
          <Pressable
            onPress={() => {}}
            style={{
              width: "100%",
              maxWidth: 440,
              maxHeight: "78%",
              borderRadius: 12,
              borderWidth: 1,
              borderColor: tokens.border,
              backgroundColor: tokens.surface,
              overflow: "hidden",
            }}
          >
            <View style={{ padding: 12, borderBottomWidth: 1, borderBottomColor: tokens.border, gap: 8 }}>
              <Text style={{ color: tokens.ink, fontSize: 13, fontWeight: "600" }}>{title}</Text>
              {searchable ? (
                <SearchField value={query} onChange={setQuery} placeholder="Filter…" tokens={tokens} />
              ) : null}
            </View>
            <ScrollView style={{ maxHeight: 360 }}>
              {filtered.length === 0 ? (
                <Text style={{ color: tokens.muted, fontSize: 12, padding: 14 }}>Nothing matches.</Text>
              ) : (
                filtered.map((option) => {
                  const active = option.value === value;
                  return (
                    <Pressable
                      key={option.value}
                      onPress={() => {
                        onSelect(option.value);
                        setOpen(false);
                      }}
                      accessibilityRole="button"
                      style={({ pressed }) => ({
                        flexDirection: "row",
                        alignItems: "center",
                        gap: 9,
                        paddingHorizontal: 12,
                        paddingVertical: 10,
                        cursor: "pointer",
                        opacity: pressed ? 0.75 : 1,
                        backgroundColor: active ? tokens.rowSelected : "transparent",
                      })}
                    >
                      {option.tone ? (
                        <Text style={{ color: option.tone, fontSize: 10, lineHeight: 13 }}>●</Text>
                      ) : null}
                      <View style={{ flex: 1, gap: 1 }}>
                        <Text style={{ color: tokens.ink, fontSize: 12, fontWeight: active ? "600" : "400" }} numberOfLines={1}>
                          {option.label}
                        </Text>
                        {option.detail ? (
                          <Text style={{ color: tokens.muted, fontSize: 11 }} numberOfLines={1}>
                            {option.detail}
                          </Text>
                        ) : null}
                      </View>
                      {active ? <Text style={{ color: tokens.accent, fontSize: 12 }}>✓</Text> : null}
                    </Pressable>
                  );
                })
              )}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

/** Small uppercase label that opens a group of settings or list rows. */
export function SectionLabel({ text, tokens, style }: { text: string; tokens: Tokens; style?: ViewStyle }) {
  return (
    <View style={style}>
      <Text
        style={{
          color: tokens.muted,
          fontSize: 10,
          fontWeight: "700",
          letterSpacing: 0.8,
          textTransform: "uppercase",
        }}
      >
        {text}
      </Text>
    </View>
  );
}

export function FieldRow({
  label,
  hint,
  tokens,
  children,
}: {
  label: string;
  hint?: string;
  tokens: Tokens;
  children: ReactNode;
}) {
  return (
    <View style={{ gap: 5 }}>
      <Text style={{ color: tokens.ink, fontSize: 12, fontWeight: "600" }}>{label}</Text>
      {hint ? (
        <Text style={{ color: tokens.muted, fontSize: 11, lineHeight: 15 }}>{hint}</Text>
      ) : null}
      {children}
    </View>
  );
}

export function TextField({
  value,
  onChange,
  placeholder,
  tokens,
  mono = false,
}: {
  value: string;
  onChange: (next: string) => void;
  placeholder?: string;
  tokens: Tokens;
  mono?: boolean;
}) {
  const [focused, setFocused] = useState(false);
  return (
    <TextInput
      value={value}
      onChangeText={onChange}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      placeholder={placeholder}
      placeholderTextColor={tokens.muted}
      autoCapitalize="none"
      autoCorrect={false}
      style={{
        borderWidth: 1,
        borderColor: focused ? withAlpha(tokens.accent, 0.6) : tokens.border,
        borderRadius: 8,
        paddingHorizontal: 10,
        paddingVertical: 8,
        color: tokens.ink,
        backgroundColor: focused ? tokens.surface : tokens.raised,
        fontSize: 12,
        ...(mono ? { fontFamily: tokens.mono } : {}),
      }}
    />
  );
}

export function Toggle({
  label,
  hint,
  value,
  onChange,
  tokens,
}: {
  label: string;
  hint?: string;
  value: boolean;
  onChange: (next: boolean) => void;
  tokens: Tokens;
}) {
  return (
    <Pressable
      onPress={() => onChange(!value)}
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityState={{ checked: value }}
      style={{ flexDirection: "row", alignItems: "flex-start", gap: 10, cursor: "pointer" }}
    >
      <View
        style={{
          width: 34,
          height: 20,
          borderRadius: 10,
          padding: 2,
          backgroundColor: value ? tokens.accent : withAlpha(tokens.ink, 0.16),
          justifyContent: "center",
          alignItems: value ? "flex-end" : "flex-start",
        }}
      >
        <View style={{ width: 16, height: 16, borderRadius: 8, backgroundColor: value ? tokens.accentInk : tokens.surface }} />
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={{ color: tokens.ink, fontSize: 12, fontWeight: "500" }}>{label}</Text>
        {hint ? (
          <Text style={{ color: tokens.muted, fontSize: 11, lineHeight: 15 }}>{hint}</Text>
        ) : null}
      </View>
    </Pressable>
  );
}
