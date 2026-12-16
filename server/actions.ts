import type { ActionTarget, CommandResult, CustomAction, EnvironmentId } from "../shared/contracts";
import { connectionFor } from "./collect";
import { loadConfigState } from "./config";
import { runShellCommand } from "./exec";
import { apiGet, scoped, type ListResponse, type ObjectMeta } from "./k8s-api";

const LIST_LIMIT = 500;

/** Kubernetes object and namespace names: DNS-1123, so nothing to inject. */
const NAME = /^[a-z0-9]([-a-z0-9.]*[a-z0-9])?$/;

function findAction(actionId: string): CustomAction {
  const action = loadConfigState().settings.actions.find((candidate) => candidate.id === actionId);
  if (!action) throw new Error(`No action "${actionId}" in clusters.json.`);
  return action;
}

function apiPrefix(apiVersion: string): string {
  return apiVersion === "v1" ? "/api/v1" : `/apis/${apiVersion}`;
}

/** The resources an action can run against, for its dropdown. */
export async function listTargets(input: {
  environmentId: EnvironmentId;
  actionId: string;
  namespace: string | null;
}): Promise<{ targets: ActionTarget[]; error: string | null }> {
  try {
    const action = findAction(input.actionId);
    const { connection } = connectionFor(input.environmentId);
    const namespace = action.target.namespace ?? input.namespace;
    const query = new URLSearchParams({ limit: String(LIST_LIMIT) });
    if (action.target.labelSelector) query.set("labelSelector", action.target.labelSelector);
    const response = await apiGet<ListResponse<{ metadata?: ObjectMeta }>>(
      connection,
      scoped(apiPrefix(action.target.apiVersion), namespace, action.target.plural, query.toString()),
    );
    const targets = (response.items ?? [])
      .map((item) => ({ name: item.metadata?.name ?? "", namespace: item.metadata?.namespace ?? "" }))
      .filter((target) => target.name !== "")
      .sort((a, b) => a.namespace.localeCompare(b.namespace) || a.name.localeCompare(b.name));
    return { targets, error: null };
  } catch (error) {
    const message = (error as Error).message;
    return {
      targets: [],
      error: message.startsWith("404") ? "This resource type does not exist in this cluster." : message,
    };
  }
}

/**
 * Fill the command template and run it. Always allowlist mode: the line is
 * split into argv without a shell, and every substituted value is validated.
 */
export function runAction(input: {
  environmentId: EnvironmentId;
  actionId: string;
  name: string;
  namespace: string;
}): Promise<CommandResult> {
  const action = findAction(input.actionId);
  if (!NAME.test(input.name)) throw new Error(`"${input.name}" is not a valid resource name.`);
  if (input.namespace !== "" && !NAME.test(input.namespace)) {
    throw new Error(`"${input.namespace}" is not a valid namespace.`);
  }
  const now = new Date();
  const values: Record<string, string> = {
    name: input.name,
    namespace: input.namespace,
    timestamp: String(Math.floor(now.getTime() / 1000)),
    isoTime: now.toISOString(),
  };
  const command = action.command.replace(/\{(\w+)\}/g, (match, key: string) => values[key] ?? match);

  return runShellCommand({
    environmentId: input.environmentId,
    command,
    namespace: input.namespace || null,
    mode: "allowlist",
  });
}
