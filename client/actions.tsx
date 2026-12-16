import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, ScrollView, Text, View } from "react-native";
import { useRpc } from "@getpaseo/plugin/client";
import {
  listActionTargets,
  runCustomAction,
  type ActionTarget,
  type CustomAction,
  type EnvironmentId,
} from "../shared/contracts";
import { errorMessage, STATUS, type Tokens } from "./theme";
import { Banner, Button, Card, Dropdown } from "./ui";

const EXAMPLE = `"settings": {
  "actions": [
    {
      "id": "resync-secret",
      "label": "Resync 1Password secret",
      "target": {
        "apiVersion": "onepassword.com/v1",
        "kind": "OnePasswordItem",
        "plural": "onepassworditems"
      },
      "command": "kubectl annotate onepassworditem {name} -n {namespace} force-sync={timestamp} --overwrite"
    }
  ]
}`;

const keyOf = (target: ActionTarget) => `${target.namespace}/${target.name}`;

function ActionCard({
  action,
  environmentId,
  namespace,
  production,
  tokens,
}: {
  action: CustomAction;
  environmentId: EnvironmentId;
  namespace: string | null;
  production: boolean;
  tokens: Tokens;
}) {
  const list = useRpc(listActionTargets);
  const run = useRpc(runCustomAction);
  const rpc = useRef({ list, run });
  rpc.current = { list, run };

  const [targets, setTargets] = useState<ActionTarget[] | null>(null);
  const [listError, setListError] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; line: string; command: string } | null>(null);

  useEffect(() => {
    let active = true;
    setTargets(null);
    rpc.current
      .list({ environmentId, actionId: action.id, namespace })
      .then((response) => {
        if (!active) return;
        setTargets(response.targets);
        setListError(response.error);
        // Keep the choice when it still exists; otherwise pick the only one.
        setSelected((current) =>
          current && response.targets.some((target) => keyOf(target) === current)
            ? current
            : response.targets.length === 1
              ? keyOf(response.targets[0])
              : null,
        );
      })
      .catch((cause: unknown) => active && setListError(errorMessage(cause)));
    return () => {
      active = false;
    };
  }, [environmentId, action.id, namespace]);

  const target = targets?.find((candidate) => keyOf(candidate) === selected) ?? null;
  const showNamespace = new Set(targets?.map((candidate) => candidate.namespace)).size > 1;

  function execute() {
    if (!target) return;
    setBusy(true);
    setResult(null);
    rpc.current
      .run({ environmentId, actionId: action.id, name: target.name, namespace: target.namespace })
      .then((response) => {
        const ok = response.refused === null && response.exitCode === 0;
        const line = (response.refused ?? (ok ? response.stdout : response.stderr || response.stdout)).trim().split("\n")[0];
        setResult({ ok, line: line || (ok ? "done" : "failed"), command: response.display });
      })
      .catch((cause: unknown) => setResult({ ok: false, line: errorMessage(cause), command: "" }))
      .finally(() => setBusy(false));
  }

  return (
    <Card tokens={tokens}>
      <Text style={{ color: tokens.ink, fontSize: 13, fontWeight: "600" }}>{action.label}</Text>
      {action.description ? <Text style={{ color: tokens.muted, fontSize: 11 }}>{action.description}</Text> : null}

      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
        <Dropdown
          title={`${action.target.kind} to act on`}
          value={selected}
          options={(targets ?? []).map((candidate) => ({
            value: keyOf(candidate),
            label: candidate.name,
            detail: showNamespace ? candidate.namespace : undefined,
          }))}
          onSelect={setSelected}
          placeholder={targets === null ? "Loading…" : targets.length === 0 ? `No ${action.target.kind}` : `Pick a ${action.target.kind}…`}
          searchable
          minWidth={240}
          tokens={tokens}
        />
        <Button
          label={busy ? "Running…" : production ? "Run on production" : "Run"}
          tone={production ? "danger" : "primary"}
          disabled={!target || busy}
          onPress={execute}
          tokens={tokens}
        />
        {busy ? <ActivityIndicator color={tokens.muted} /> : null}
      </View>

      {listError ? <Text style={{ color: STATUS.critical, fontSize: 11 }}>■ {listError}</Text> : null}
      {result ? (
        <View style={{ gap: 2 }}>
          <Text selectable style={{ color: result.ok ? STATUS.good : STATUS.critical, fontSize: 11 }}>
            {result.ok ? "●" : "■"} {result.line}
          </Text>
          {result.command ? (
            <Text selectable style={{ color: tokens.muted, fontSize: 11, fontFamily: tokens.mono }}>
              {result.command}
            </Text>
          ) : null}
        </View>
      ) : (
        <Text style={{ color: tokens.muted, fontSize: 11, fontFamily: tokens.mono }} numberOfLines={2}>
          {action.command}
        </Text>
      )}
    </Card>
  );
}

/** User-defined one-click actions from clusters.json. */
export function ActionsPane({
  actions,
  environmentId,
  namespace,
  production,
  configPath,
  tokens,
  compact,
}: {
  actions: CustomAction[];
  environmentId: EnvironmentId;
  namespace: string | null;
  production: boolean;
  configPath: string;
  tokens: Tokens;
  compact: boolean;
}) {
  const visible = actions.filter((action) => !action.environments || action.environments.includes(environmentId));

  return (
    <ScrollView contentContainerStyle={{ padding: compact ? 10 : 14, gap: 12 }}>
      {visible.length === 0 ? (
        <Banner
          tone="warning"
          title={actions.length === 0 ? "No actions configured yet" : "No actions for this cluster"}
          lines={[
            `Actions are one-click kubectl commands you define yourself in ${configPath}.`,
            "Each one gets a dropdown of the resources it can act on. For example:",
          ]}
          tokens={tokens}
        />
      ) : (
        visible.map((action) => (
          <ActionCard
            key={action.id}
            action={action}
            environmentId={environmentId}
            namespace={namespace}
            production={production}
            tokens={tokens}
          />
        ))
      )}
      {visible.length === 0 ? (
        <Card tokens={tokens}>
          <Text selectable style={{ color: tokens.ink, fontSize: 11, fontFamily: tokens.mono }}>
            {EXAMPLE}
          </Text>
          <Text style={{ color: tokens.muted, fontSize: 11 }}>
            Placeholders: {"{name}"}, {"{namespace}"}, {"{timestamp}"}, {"{isoTime}"}. Commands run without a shell, using
            the command bar's allowlist. Optional: target.namespace, target.labelSelector, environments.
          </Text>
        </Card>
      ) : null}
    </ScrollView>
  );
}
