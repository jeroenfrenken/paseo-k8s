<img src="assets/icon.png" width="96" alt="">

# Paseo Kubernetes

A [Paseo](https://paseo.sh) plugin that puts a live Kubernetes panel in your sidebar. Browse workloads, pods, nodes, events and Flux delivery state; read logs in a resizable dock; run `kubectl` commands against the selected cluster; define your own one-click actions; and hand a resource's live context to a new agent.

![Overview, Pods, logs and Flux inside Paseo](screenshots/overview.png)

## Features

- **Cluster switcher** — keep as many clusters as you like in one header dropdown. Production clusters carry a red `PRODUCTION` badge and red accents.
- **Overview** — replica availability, workload/pod/restart/warning counts, pods by phase, and per-node CPU and memory pressure.
- **Resource tables** — Pods, Deployments, StatefulSets, DaemonSets, Nodes and Events as dense, sortable tables with live CPU and memory, search-as-you-type and a namespace filter. Open as many tabs as you like from the `+` chooser.
- **Detail drawer** — stat tiles, full properties, owner links, a workload's pods, and one-click commands that open in the shell (`describe`, `get -o yaml`, `rollout status`, `top`, `events`).
- **Logs and shell dock** — resizable and collapsible. Log tabs offer 100/500/2000 line tails, container switching, previous-container logs after a restart, follow and search. The Shell tab runs commands with `KUBECONFIG` already set.
- **Flux** — deployed git revision, local checkout comparison (ahead commits, never fetched), Sources, Kustomizations, Helm releases, ImagePolicies with update-pending detection, and Reconcile/Suspend/Resume actions.
- **Custom actions** — declare your own allowlisted `kubectl` templates in `clusters.json`; they appear as one-click actions with a target dropdown in the **Actions** view.
- **Ask an agent** — launch a new Paseo workspace and agent with the selected resource's live context (status, events, logs), with project, provider, model and auto-approve controls.
- **Attachment source** — attach pods, workloads or nodes with their live context to any agent prompt from Paseo's composer.
- **Settings screen** — manage clusters, kubeconfig/context selection, connection tests, command allowlist/mode/timeout, Flux repo path and the config file location.

## Screenshots

| | |
| --- | --- |
| **Pods table** — live CPU/memory, sortable columns, search and namespace filter. | **Detail drawer** — properties, linked owner, actions and Ask an agent. |
| ![Pods table](screenshots/pods.png) | ![Detail drawer](screenshots/detail.png) |
| **Pod logs** — docked logs beside the detail drawer. | **Flux** — revision, local comparison and resource rows with actions. |
| ![Pod logs](screenshots/logs.png) | ![Flux](screenshots/flux.png) |
| **Custom actions** — one-click templated `kubectl` actions. | **Shell** — command bar with KUBECONFIG set and allowlist status. |
| ![Actions](screenshots/actions.png) | ![Shell](screenshots/shell.png) |
| **Settings** — cluster editor with production badge and connection test. | **Add a view** — open any resource view as another tab. |
| ![Settings](screenshots/settings.png) | ![Add a view](screenshots/chooser.png) |

## Install

Requires Paseo **0.21.4** or later.

```sh
paseo plugin add jeroenfrenken/paseo-k8s
```

Or from a local clone:

```sh
git clone git@github.com:jeroenfrenken/paseo-k8s.git
cd paseo-k8s && npm install
paseo plugin install "$PWD"
```

Once installed:

```sh
paseo plugin status k8s     # is there a newer commit?
paseo plugin update k8s     # pull it in
paseo plugin reload k8s     # apply local source edits
paseo plugin logs k8s       # what the plugin printed
```

Nothing is configured out of the box. On first run the panel looks for kubeconfigs it recognizes, checks which command-line tools are installed, and takes you to Settings to add a cluster. Browse to a cluster directly from the sidebar item, or run **Open Kubernetes** from the Command Center.

## Getting started

The panel talks straight to the Kubernetes API over HTTPS using a kubeconfig per cluster. With no configuration yet, it discovers common kubeconfig locations such as `~/.config/kubernetes-mcp/*.toml` (the `k8s-staging` / `k8s-prod` MCP server setup), `~/.config/kubernetes-mcp/<env>.kubeconfig` and conventionally named files under `~/.kube`.

Add or edit clusters under **Settings → Clusters**:

- **Display name** — the label in the header dropdown.
- **Production cluster** — marks the cluster red everywhere, including the header badge and action buttons.
- **Kubeconfig file** — absolute path; `~` is expanded.
- **Context** — read from the kubeconfig's contexts; *Default* uses `current-context`.
- **Default namespace** — the namespace the panel opens on; blank means all namespaces.
- **Test connection** — verifies the kubeconfig and API server reachability.

### Cluster header

The header shows the cluster dropdown, an inline `PRODUCTION` badge when applicable, Refresh, Auto (5s auto-refresh), Shell and Settings, plus the live context, API server, Kubernetes version and last update time. Below it sits the tab strip with the namespace filter.

### Views

The `+` button opens the **Add a view** picker. Available views: Overview, Pods, Deployments, StatefulSets, DaemonSets, Nodes, Events, Flux (when Flux CRDs are present) and Actions. Each view gets its own tab, search, sort and scroll state. The namespace dropdown filters the resource views; Flux is cluster-wide by design.

### Attaching cluster context to an agent

From an agent's composer, choose **Kubernetes** in the attachment source picker and search. Both configured clusters are searched, and each result is labelled with its environment. Unhealthy resources rank first.

- **Pods** arrive with phase, restart count, node, CPU/memory, recent warning events and the last 80 log lines.
- **Workloads** arrive with replica counts, health, condition message, images, every pod's status, related warning events and a log tail from up to four pods (running pods preferred).
- **Nodes** arrive with pressure/capacity and scheduled pods.

Cluster listings are cached for 20 seconds while you type; logs are fetched live for the results you actually pick.

### Ask an agent from the detail drawer

Selecting a pod, workload, node or event opens the detail drawer. For pods, workloads and nodes an **✦ Ask an agent** button opens an inline launcher:

- Edit the instruction (prefilled for the resource kind).
- Pick the target project, **Worktree** or **Local** isolation (non-git projects only offer Local).
- Pick the provider and model from the daemon's live catalogue; providers with no selectable models are omitted.
- Keep **Approve routine tool use automatically** on to start in the provider's own auto mode (`auto` for Claude, `auto-review` for Codex, `agent` for Cursor, `build` for OpenCode) when the provider reports it. These modes still route decisions through the provider's safety mechanism rather than bypassing permissions.
- A fresh workspace is always created, tagged with `source=k8s-plugin`, `environment` and `resource` labels.

### Bottom dock

The dock is resizable by dragging its top handle and collapsible from the chevron.

- **Log tabs** — one per pod; several can be open at once. Choose 100, 500 or 2000 tail lines, switch containers on multi-container pods, toggle **Previous** when a pod has restarted, enable **Follow** for 5-second polling, filter lines with the search box, and reload. Timestamps render as wall-clock time. Output is capped at 400 KB per stream.
- **Shell tab** — type one command at a time with `KUBECONFIG` pointed at the selected cluster and the selected namespace set. Up/down arrows walk history. The status line shows the cluster, namespace, active mode (`▲ bash` in full bash mode) and a settings shortcut. It is not a PTY, so interactive commands like `kubectl exec -it` do not work.

## Flux (GitOps)

The **Flux** tab reads Flux CRDs directly from the cluster API and shows:

- **Deployed revision** — the git revision applied across Kustomizations, e.g. `main@1a2b3c4`.
- **Local comparison** — if a Flux GitOps checkout is available, it says whether the branch is in sync or lists commits not yet applied. Comparison is strictly read-only: it never fetches or modifies the working tree. If the deployed commit is missing from the local clone it says so rather than running `git fetch`.
- **Sources, Kustomizations, Helm releases and ImagePolicies** — ready/failed/suspended state, source path or chart, applied revision and condition message. ImagePolicies are flagged **update pending** when the resolved image differs from what a workload is running.
- **Actions** — **Reconcile** (sets the standard `reconcile.fluxcd.io/requestedAt` annotation) and **Suspend**/**Resume** (patches `spec.suspend`) for supported kinds. These run as fixed `kubectl` calls in allowlist mode and show their result inline.

The repo is found at `PASEO_K8S_FLUX_REPO`, then `settings.fluxRepoPath` in `clusters.json`, then `~/flux`. Flux state ignores the panel's namespace filter.

## Custom actions

Define one-click commands in `clusters.json` under `settings.actions`:

```json
{
  "settings": {
    "actions": [
      {
        "id": "resync-secret",
        "label": "Resync 1Password secret",
        "description": "Forces the 1Password operator to pull the item again.",
        "target": {
          "apiVersion": "onepassword.com/v1",
          "kind": "OnePasswordItem",
          "plural": "onepassworditems"
        },
        "command": "kubectl annotate onepassworditem {name} -n {namespace} force-sync={timestamp} --overwrite"
      }
    ]
  }
}
```

Each action appears in the **Actions** view with a searchable dropdown of the resources it can act on:

- `target.apiVersion` — `v1` for core resources, otherwise `group/version`.
- `target.kind`, `target.plural` — the kind label and API plural.
- `target.namespace` — optional fixed namespace; otherwise the panel's namespace filter applies.
- `target.labelSelector` — optional label selector for narrowing targets.
- `environments` — optional array of cluster IDs; omitted means every cluster.
- `command` — template with `{name}`, `{namespace}`, `{timestamp}` and `{isoTime}` placeholders. Commands run in allowlist mode without a shell, so the first word must be an allowed program and resource names are validated. On production clusters the run button is red and labelled **Run on production**.

When no actions are configured, the Actions view shows an example to copy.

## Command bar

The shell runs commands on the daemon host with `KUBECONFIG` set for the selected environment. **Settings → Command bar** controls it:

- **Allowlist only** (default, recommended) — the first word must be one of the listed programs (`kubectl`, `helm`, `kustomize` by default). The line is split into arguments directly, with no shell, so quoting tricks and injection do not happen; pipes, redirects and wildcards are refused.
- **Full bash** — the whole line goes to `bash -lc`; pipes, redirects and wildcards work, and anything on `PATH` can run, including destructive commands. The UI marks it *less safe* and the shell header shows `▲ bash`.

Missing optional tools never block browsing; the checklist explains what each tool unlocks.

## Configuration

Config lives at `~/.config/paseo-k8s/clusters.json`. A typical file:

```json
{
  "environments": [
    {
      "id": "staging",
      "label": "Staging",
      "kubeconfig": "~/.config/kubernetes-mcp/staging.kubeconfig",
      "context": null,
      "namespace": null,
      "isProduction": false
    },
    {
      "id": "prod",
      "label": "Production",
      "kubeconfig": "~/.config/kubernetes-mcp/prod.kubeconfig",
      "context": null,
      "namespace": "app",
      "isProduction": true
    }
  ],
  "settings": {
    "fluxRepoPath": null,
    "commandAllowlist": ["kubectl", "helm", "kustomize"],
    "commandMode": "allowlist",
    "commandTimeoutSeconds": 60,
    "actions": []
  }
}
```

**Using a config file elsewhere.** In **Settings → Config file**, point at another `clusters.json` (or a directory containing one). The pointer is stored in `~/.config/paseo-k8s/pointer.json`; **Use default** clears it. `PASEO_K8S_CONFIG` overrides both.

### Credentials

Supported kubeconfig auth: bearer `token`, `tokenFile`, client certificates (`client-certificate-data` / `client-key-data` or file forms), basic auth, and `exec` credential plugins (`client.authentication.k8s.io`, e.g. `aws eks get-token`). Exec credentials are resolved before requests, with concurrent requests sharing one invocation, and cached until a minute before expiry or until an API request returns HTTP 401. `KUBERNETES_EXEC_INFO` is passed with the configured API version and `interactive: false`; plugins requiring `interactiveMode: Always` cannot run in the daemon. `certificate-authority-data`, `tls-server-name` and `insecure-skip-tls-verify` are honoured.

`auth-provider` (OIDC and similar) is not supported — use a kubeconfig with a token, client certificate or exec plugin instead.

Everything the panel does on its own is read-only (`GET` to the Kubernetes API, including pod logs). Writes happen only when you explicitly run a Flux action, custom action or command-bar command. Kubernetes RBAC on the credential remains the authorization boundary; resources the credential cannot list appear under *Partial data* while the rest of the view loads. CPU and memory columns require metrics-server and disappear when it is unavailable.

## Development

```sh
npm install
npm run check          # typecheck + client/server boundary + regression tests
paseo plugin reload k8s
paseo plugin logs k8s
```

`reload` picks up edits when the plugin runs from a directory. If installed from Git with `paseo plugin add`, it runs from a checkout under `~/.paseo/plugins`; commit, push, then `paseo plugin update k8s`.

Layout:

| File | Runs on | Purpose |
|---|---|---|
| `index.client.tsx` | app | client entry: screen, sidebar item, attachment source, command-center items |
| `index.server.ts` | daemon | server entry: every RPC handler |
| `shared/contracts.ts` | both | zod RPC contracts and shared types |
| `server/config.ts` | daemon | `clusters.json` read/write, pointer file, kubeconfig discovery |
| `server/kubeconfig.ts` | daemon | kubeconfig → connection (server, TLS material, credentials) |
| `server/yaml.ts` | daemon | minimal YAML reader for the kubeconfig subset |
| `server/k8s-api.ts` | daemon | HTTPS GET against the API server, resource types |
| `server/collect.ts` | daemon | fetches and shapes the snapshot: workloads, pods, nodes, metrics, events |
| `server/flux.ts` | daemon | Flux resources, git comparison and reconcile/suspend actions |
| `server/actions.ts` | daemon | custom action target listing and templated command execution |
| `server/attach.ts` | daemon | composer attachment search and context bundles |
| `server/agent.ts` | daemon | workspace/provider/model discovery and agent creation via PaseoApi |
| `server/node-context.ts` | daemon | node context bundle |
| `server/exec.ts` | daemon | the command runner behind the shell tab |
| `client/main.tsx` | app | screen shell: header, tabs, split layout, dock |
| `client/list.tsx` | app | sortable, searchable resource table |
| `client/detail.tsx` | app | detail drawer |
| `client/flux.tsx` | app | Flux view |
| `client/actions.tsx` | app | custom actions view |
| `client/launch.tsx` | app | Ask an agent panel |
| `client/dock.tsx` | app | resizable dock, log tabs, shell tab |
| `client/settings.tsx` | app | Settings screen and sidebar |
| `client/chooser.tsx` | app | tab picker, tool checklist and first-run screen |
| `client/owner.ts` | app | workload owner matching for pod search |
| `client/ui.tsx` | app | shared primitives (cards, chips, buttons, tiles, meters, dropdowns) |
| `client/theme.ts` | app | status palette, tokens, formatters |

**The directories are load-bearing.** Paseo compiles the two entries separately and refuses to pull a `server/` module into the app bundle, a `client/` module into the daemon bundle, or any `node:` builtin into the app bundle. `shared/` lands in both, so it must never import `node:` builtins. `npm run check` enforces all of that locally, before the plugin is loaded.

## License

MIT, see [LICENSE](LICENSE).
