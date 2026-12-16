import type { PluginClientContext, PluginSidebarItemProps } from "@getpaseo/plugin/client";
import { SidebarRow } from "@getpaseo/plugin/client/ui";
import { searchClusterAttachments } from "./shared/contracts";
import { KubernetesSurface } from "./client/main";

const SCREEN_ID = "kubernetes";

function KubernetesSidebarItem({ currentScreen, openScreen }: PluginSidebarItemProps) {
  return (
    <SidebarRow
      icon="Boxes"
      label="Kubernetes"
      active={currentScreen?.screenId === SCREEN_ID}
      onPress={() => openScreen({ screenId: SCREEN_ID })}
    />
  );
}

export default function contribute(client: PluginClientContext) {
  // Every add* call returns its own remover, so cleanup is just calling them.
  const removers = [
    client.addScreen({
      id: SCREEN_ID,
      title: "Kubernetes",
      Component: KubernetesSurface,
    }),

    client.addSidebarHeaderItem({
      id: "kubernetes",
      title: "Kubernetes",
      Component: KubernetesSidebarItem,
    }),

    client.addAttachmentSource({
      id: "kubernetes",
      title: "Kubernetes",
      icon: "Boxes",
      pickerTitle: "Attach a workload or pod",
      searchPlaceholder: "Search pods and workloads…",
      search: searchClusterAttachments,
    }),

    client.addCommandCenterItem({
      id: "open-kubernetes",
      title: "Open Kubernetes",
      icon: "Boxes",
      keywords: ["k8s", "kubernetes", "cluster", "pods", "deployments", "staging", "production"],
      context: "global",
      onSelect({ openScreen }) {
        openScreen({ screenId: SCREEN_ID });
      },
    }),

    client.addCommandCenterItem({
      id: "open-kubernetes-from-workspace",
      title: "Open Kubernetes",
      icon: "Boxes",
      keywords: ["k8s", "kubernetes", "cluster", "pods", "deployments"],
      context: "workspace",
      onSelect({ openScreen }) {
        openScreen({ screenId: SCREEN_ID });
      },
    }),
  ];

  let removed = false;
  return () => {
    // Removers must tolerate being called twice.
    if (removed) return;
    removed = true;
    for (const remove of removers) remove();
  };
}
