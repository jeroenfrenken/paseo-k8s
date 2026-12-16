import { useMemo, useState } from "react";
import { Pressable, ScrollView, Text, View, type LayoutChangeEvent } from "react-native";
import type { ClusterEvent, ClusterNode, Overview, Pod, Workload } from "../shared/contracts";
import {
  formatAge,
  formatCpu,
  formatMemory,
  HEALTH_STYLE,
  STATUS,
  withAlpha,
  type Tokens,
} from "./theme";
import { podHaystack } from "./owner";

export type ResourceKind =
  | "overview"
  | "pods"
  | "deployments"
  | "statefulsets"
  | "daemonsets"
  | "nodes"
  | "events"
  | "flux"
  | "actions";

export const RESOURCE_LABELS: Record<ResourceKind, string> = {
  overview: "Overview",
  pods: "Pods",
  deployments: "Deployments",
  statefulsets: "Stateful Sets",
  daemonsets: "Daemon Sets",
  nodes: "Nodes",
  events: "Events",
  flux: "Flux",
  actions: "Actions",
};

export const RESOURCE_GLYPHS: Record<ResourceKind, string> = {
  overview: "▦",
  pods: "◉",
  deployments: "▲",
  statefulsets: "▤",
  daemonsets: "▣",
  nodes: "◈",
  events: "!",
  flux: "⟳",
  actions: "▶",
};

/** A row is whatever the tab lists; `selectionKey` is what the drawer keys on. */
export interface Row {
  selectionKey: string;
  cells: (string | number | null)[];
  /** Sortable values, parallel to `cells`. */
  sortValues: (string | number | null)[];
  health: { color: string; glyph: string; label: string };
  /** Free text the search box matches against. */
  haystack: string;
}

export interface ColumnSpec {
  title: string;
  width?: number;
  flex?: number;
  align?: "left" | "right";
  numeric?: boolean;
}

export interface TableModel {
  columns: ColumnSpec[];
  rows: Row[];
}

const NAME_COLUMN: ColumnSpec = { title: "Name", flex: 1 };

function workloadRows(items: Workload[], showUsage: boolean): TableModel {
  return {
    columns: [
      NAME_COLUMN,
      { title: "Namespace", width: 130 },
      { title: "Ready", width: 62, align: "right" },
      ...(showUsage
        ? ([
            { title: "CPU", width: 62, align: "right", numeric: true },
            { title: "Memory", width: 74, align: "right", numeric: true },
          ] as ColumnSpec[])
        : []),
      { title: "Restarts", width: 66, align: "right", numeric: true },
      { title: "Age", width: 52, align: "right" },
    ],
    rows: items.map((item) => ({
      selectionKey: item.key,
      health: HEALTH_STYLE[item.health],
      haystack: `${item.name} ${item.namespace} ${item.kind} ${item.health} ${item.images.join(" ")}`.toLowerCase(),
      cells: [
        item.name,
        item.namespace,
        `${item.ready}/${item.desired}`,
        ...(showUsage ? [formatCpu(item.cpuMilli), formatMemory(item.memoryBytes)] : []),
        item.restarts,
        formatAge(item.createdAt),
      ],
      sortValues: [
        item.name,
        item.namespace,
        item.desired === 0 ? 0 : item.ready / item.desired,
        ...(showUsage ? [item.cpuMilli, item.memoryBytes] : []),
        item.restarts,
        item.createdAt ? -new Date(item.createdAt).getTime() : 0,
      ],
    })),
  };
}

function podRows(items: Pod[], showUsage: boolean): TableModel {
  return {
    columns: [
      NAME_COLUMN,
      { title: "Namespace", width: 130 },
      { title: "Ready", width: 56, align: "right" },
      { title: "Status", width: 108 },
      ...(showUsage
        ? ([
            { title: "CPU", width: 62, align: "right", numeric: true },
            { title: "Memory", width: 74, align: "right", numeric: true },
          ] as ColumnSpec[])
        : []),
      { title: "Restarts", width: 66, align: "right", numeric: true },
      { title: "Node", width: 150 },
      { title: "Age", width: 52, align: "right" },
    ],
    rows: items.map((item) => ({
      selectionKey: item.key,
      health: HEALTH_STYLE[item.health],
      haystack: podHaystack(item),
      cells: [
        item.name,
        item.namespace,
        `${item.readyContainers}/${item.totalContainers}`,
        item.reason ?? item.phase,
        ...(showUsage ? [formatCpu(item.cpuMilli), formatMemory(item.memoryBytes)] : []),
        item.restarts,
        item.node ?? "—",
        formatAge(item.createdAt),
      ],
      sortValues: [
        item.name,
        item.namespace,
        item.totalContainers === 0 ? 0 : item.readyContainers / item.totalContainers,
        item.reason ?? item.phase,
        ...(showUsage ? [item.cpuMilli, item.memoryBytes] : []),
        item.restarts,
        item.node ?? "",
        item.createdAt ? -new Date(item.createdAt).getTime() : 0,
      ],
    })),
  };
}

function nodeRows(items: ClusterNode[]): TableModel {
  return {
    columns: [
      NAME_COLUMN,
      { title: "Roles", width: 96 },
      { title: "Status", width: 96 },
      { title: "CPU", width: 92, align: "right", numeric: true },
      { title: "Memory", width: 104, align: "right", numeric: true },
      { title: "Pods", width: 52, align: "right", numeric: true },
      { title: "Version", width: 88 },
      { title: "Age", width: 52, align: "right" },
    ],
    rows: items.map((item) => ({
      selectionKey: item.key,
      health: HEALTH_STYLE[item.health],
      haystack: `${item.name} ${item.roles.join(" ")} ${item.kubeletVersion ?? ""}`.toLowerCase(),
      cells: [
        item.name,
        item.roles.join(", "),
        item.ready ? (item.schedulable ? "Ready" : "Cordoned") : "NotReady",
        item.cpuCapacityMilli
          ? `${formatCpu(item.cpuMilli)} / ${formatCpu(item.cpuCapacityMilli)}`
          : formatCpu(item.cpuMilli),
        item.memoryCapacityBytes
          ? `${formatMemory(item.memoryBytes)} / ${formatMemory(item.memoryCapacityBytes)}`
          : formatMemory(item.memoryBytes),
        item.podCount,
        item.kubeletVersion ?? "—",
        formatAge(item.createdAt),
      ],
      sortValues: [
        item.name,
        item.roles.join(", "),
        item.ready ? 1 : 0,
        item.cpuMilli,
        item.memoryBytes,
        item.podCount,
        item.kubeletVersion ?? "",
        item.createdAt ? -new Date(item.createdAt).getTime() : 0,
      ],
    })),
  };
}

function eventRows(items: ClusterEvent[]): TableModel {
  return {
    columns: [
      { title: "Reason", width: 170 },
      { title: "Object", width: 200 },
      { title: "Message", flex: 1 },
      { title: "Count", width: 56, align: "right", numeric: true },
      { title: "Last seen", width: 68, align: "right" },
    ],
    rows: items.map((item) => ({
      selectionKey: item.key,
      health: item.type === "Warning" ? HEALTH_STYLE.degraded : HEALTH_STYLE.down,
      haystack: `${item.reason} ${item.object} ${item.message} ${item.namespace}`.toLowerCase(),
      cells: [item.reason, item.object, item.message, item.count, formatAge(item.lastSeen)],
      sortValues: [
        item.reason,
        item.object,
        item.message,
        item.count,
        item.lastSeen ? -new Date(item.lastSeen).getTime() : 0,
      ],
    })),
  };
}

export function buildTable(kind: ResourceKind, overview: Overview): TableModel {
  const showUsage = overview.metricsAvailable;
  switch (kind) {
    case "pods":
      return podRows(overview.pods, showUsage);
    case "deployments":
      return workloadRows(overview.workloads.filter((item) => item.kind === "Deployment"), showUsage);
    case "statefulsets":
      return workloadRows(overview.workloads.filter((item) => item.kind === "StatefulSet"), showUsage);
    case "daemonsets":
      return workloadRows(overview.workloads.filter((item) => item.kind === "DaemonSet"), showUsage);
    case "nodes":
      return nodeRows(overview.nodes);
    case "events":
      return eventRows(overview.events);
    default:
      return { columns: [], rows: [] };
  }
}

function compare(left: string | number | null, right: string | number | null): number {
  if (left === null) return right === null ? 0 : 1;
  if (right === null) return -1;
  if (typeof left === "number" && typeof right === "number") return left - right;
  return String(left).localeCompare(String(right));
}

function columnStyle(column: ColumnSpec) {
  return column.flex ? { flex: column.flex, minWidth: 160 } : { width: column.width ?? 100 };
}

export function ResourceTable({
  model,
  query,
  selectedKey,
  tokens,
  onSelect,
  emptyLabel,
}: {
  model: TableModel;
  query: string;
  selectedKey: string | null;
  tokens: Tokens;
  onSelect: (key: string) => void;
  emptyLabel: string;
}) {
  const [sort, setSort] = useState<{ index: number; ascending: boolean } | null>(null);
  const [hoverKey, setHoverKey] = useState<string | null>(null);
  const [viewportWidth, setViewportWidth] = useState(0);

  const rows = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const filtered = needle === "" ? model.rows : model.rows.filter((row) => row.haystack.includes(needle));
    if (!sort) return filtered;
    const sorted = [...filtered].sort(
      (left, right) => compare(left.sortValues[sort.index], right.sortValues[sort.index]),
    );
    return sort.ascending ? sorted : sorted.reverse();
  }, [model.rows, query, sort]);

  // Wide enough that the columns keep their shape; the strip scrolls sideways
  // instead of crushing cells when the detail drawer or a narrow window shrinks it.
  const minWidth =
    16 + 10 + model.columns.length * 8 +
    model.columns.reduce((total, column) => total + (column.flex ? 180 : (column.width ?? 100)), 0);
  const contentWidth = Math.max(viewportWidth, minWidth);

  const onLayout = (event: LayoutChangeEvent) => {
    const next = event.nativeEvent.layout.width;
    if (next > 0 && Math.abs(next - viewportWidth) > 0.5) setViewportWidth(next);
  };

  const body = (
    <View style={{ width: contentWidth }}>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: 8,
          paddingVertical: 8,
          paddingHorizontal: 8,
          borderBottomWidth: 1,
          borderBottomColor: tokens.border,
          backgroundColor: withAlpha(tokens.ink, 0.02),
        }}
      >
        <View style={{ width: 10 }} />
        {model.columns.map((column, index) => {
          const active = sort?.index === index;
          return (
            <Pressable
              key={column.title}
              onPress={() =>
                setSort((current) =>
                  current?.index === index
                    ? { index, ascending: !current.ascending }
                    : { index, ascending: true },
                )
              }
              style={({ pressed }) => [
                columnStyle(column),
                { cursor: "pointer", opacity: pressed ? 0.65 : 1 },
              ]}
            >
              <Text
                style={{
                  color: active ? tokens.ink : tokens.muted,
                  fontSize: 10,
                  fontWeight: "600",
                  letterSpacing: 0.3,
                  textAlign: column.align === "right" ? "right" : "left",
                }}
                numberOfLines={1}
              >
                {column.title}
                {active ? (sort.ascending ? " ↑" : " ↓") : ""}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {rows.length === 0 ? (
        <Text style={{ color: tokens.muted, fontSize: 12, padding: 16 }}>
          {query.trim() === "" ? emptyLabel : `Nothing matches "${query.trim()}".`}
        </Text>
      ) : (
        rows.map((row, rowIndex) => {
          const selected = row.selectionKey === selectedKey;
          const hovered = hoverKey === row.selectionKey;
          return (
            <Pressable
              key={row.selectionKey}
              onPress={() => onSelect(row.selectionKey)}
              onHoverIn={() => setHoverKey(row.selectionKey)}
              onHoverOut={() => setHoverKey((current) => (current === row.selectionKey ? null : current))}
              style={({ pressed }) => ({
                flexDirection: "row",
                alignItems: "center",
                gap: 8,
                paddingVertical: 7,
                paddingHorizontal: 8,
                cursor: "pointer",
                opacity: pressed ? 0.75 : 1,
                backgroundColor: selected
                  ? tokens.rowSelected
                  : hovered
                    ? tokens.rowHover
                    : rowIndex % 2 === 1
                      ? tokens.row
                      : "transparent",
              })}
            >
              <Text style={{ width: 10, color: row.health.color, fontSize: 10, lineHeight: 13 }}>
                {row.health.glyph}
              </Text>
              {model.columns.map((column, index) => (
                <Text
                  key={column.title}
                  numberOfLines={1}
                  style={{
                    ...columnStyle(column),
                    color: index === 0 ? tokens.ink : tokens.muted,
                    fontSize: 12,
                    fontWeight: index === 0 ? "500" : "400",
                    textAlign: column.align === "right" ? "right" : "left",
                    ...(column.numeric ? { fontVariant: ["tabular-nums" as const] } : {}),
                  }}
                >
                  {row.cells[index] ?? "—"}
                </Text>
              ))}
            </Pressable>
          );
        })
      )}
    </View>
  );

  const criticalCount = rows.filter((row) => row.health.color === STATUS.critical).length;

  return (
    <View style={{ flex: 1 }} onLayout={onLayout}>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 12 }}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {body}
        </ScrollView>
      </ScrollView>
      <View
        style={{
          paddingHorizontal: 12,
          paddingVertical: 7,
          borderTopWidth: 1,
          borderTopColor: tokens.border,
          flexDirection: "row",
          alignItems: "center",
          gap: 10,
        }}
      >
        <Text style={{ color: tokens.muted, fontSize: 11, fontVariant: ["tabular-nums"] }}>
          {rows.length}
          {rows.length === model.rows.length ? "" : ` of ${model.rows.length}`} items
        </Text>
        {criticalCount > 0 ? (
          <Text style={{ color: STATUS.critical, fontSize: 11, fontWeight: "600" }}>
            ■ {criticalCount} down
          </Text>
        ) : null}
      </View>
    </View>
  );
}
