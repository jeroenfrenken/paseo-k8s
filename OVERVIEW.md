Paseo Kubernetes adds a Kubernetes screen to Paseo. It connects to the clusters you configure with kubeconfigs, shows live workload health and metrics, streams pod logs in a dock, compares Flux GitOps state, runs allowlisted commands from a shell tab, and can hand a resource's live context to a Paseo agent.

## How it works

The plugin reads kubeconfig files on the Paseo daemon host and talks to each cluster's Kubernetes API server directly over HTTPS. Browsing is read-only: it issues GET requests for workloads, pods, nodes, events, node and pod metrics (when metrics-server is available), pod logs, and Flux custom resources. Kubernetes RBAC on the configured credential decides what is visible; resources the credential cannot list are reported as partial data while the rest loads.

No extra software is needed to browse a cluster. Optional command-line tools add capabilities: `kubectl` unlocks the shell tab and Flux reconcile/suspend buttons, `git` lets the Flux view compare the deployed revision with a local checkout, and `helm` or `flux` are available to the command bar if allowlisted. The setup screen and Settings show which tools are installed and how to install missing ones.

## Setup

Paseo 0.21.4 or later is required. After enabling the plugin, open the Kubernetes item in Paseo's sidebar. On first run it lists kubeconfigs it discovers in common locations and links to Settings. Add a cluster in **Settings → Clusters**: give it a display name, a kubeconfig path (tilde is expanded), optionally a context and default namespace, and mark it as production if it should be highlighted in red. Each cluster has a connection test.

Clusters can also be defined in `~/.config/paseo-k8s/clusters.json`, along with plugin settings: command allowlist, command mode, command timeout, optional Flux checkout path, and custom actions. A pointer file can redirect the plugin to another configuration file.

## What it shows

- **Overview**: replica availability, workload, pod, restart and warning counts, pods by phase, and per-node CPU and memory pressure.
- **Resource tables**: Pods, Deployments, StatefulSets, DaemonSets, Nodes and Events in sortable, searchable tabs with a namespace filter. Tabs can be opened, closed and switched independently.
- **Detail drawer**: properties, replica/capacity meters, linked owner or pod links, and actions that prefill the shell tab with commands such as `describe`, `get -o yaml`, `rollout status`, `top` and `events`.
- **Logs and shell dock**: docked pod logs with line-count, container, previous-container, follow and search controls, plus a shell tab that runs one command at a time with `KUBECONFIG` set for the selected cluster and namespace.
- **Flux**: deployed revision, optional read-only comparison with a local Git checkout, Sources, Kustomizations, Helm releases and ImagePolicies, with update-pending detection and Reconcile/Suspend/Resume actions.
- **Custom actions**: user-defined command templates from the config file, each with a resource target picker and allowlisted execution.
- **Agents**: an Ask an agent panel in the detail drawer creates a fresh Paseo workspace and agent with the resource's status, events and logs as context, choosing project, isolation, provider and model. The same context bundle can be attached to any prompt through Paseo's composer attachment source. Auto-approve mode uses the provider's own routine-approval mode when offered.

Everything the panel does by itself is read-only. It writes to the cluster only when you explicitly run a Flux action, a custom action or a shell command, and those all use the allowlisted command path or fixed kubectl calls. The shell tab is not a terminal: interactive commands that need a TTY, such as `kubectl exec -it`, do not work. Kubeconfig `auth-provider` entries are not supported; use token, client certificate or `exec` credential plugin authentication.

## Data and permissions

The plugin runs on the Paseo daemon host and needs read access to the configured kubeconfig files and the plugin config directory. It connects to the API servers named in those kubeconfigs. Cluster data stays on the host and goes to the cluster API; it is not sent to external services by the plugin. When you attach cluster context or launch an agent, the resulting prompt and context go through Paseo to the agent provider you selected, using Paseo's normal agent flow. Commands you run from the shell or custom actions execute on the daemon host as the daemon user, with the kubeconfig's credentials.

See the README for config examples, custom action definitions, security details and development commands.
