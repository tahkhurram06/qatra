import type { IconName } from "./Icon";

export const TABS: { href: string; label: string; icon: IconName }[] = [
  { href: "/", label: "Map", icon: "map" },
  { href: "/report", label: "Report", icon: "camera" },
  { href: "/tanker", label: "Tanker", icon: "truck" },
  { href: "/areas", label: "Areas", icon: "chart" },
];
