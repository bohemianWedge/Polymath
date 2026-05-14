import {
  AppWindow,
  BookOpen,
  Folder,
  Globe,
  Terminal,
  type LucideIcon,
} from "lucide-react";
import type { ResourceType } from "@/lib/db/schema";

const ICONS: Record<ResourceType, LucideIcon> = {
  folder: Folder,
  obsidian: BookOpen,
  url: Globe,
  terminal: Terminal,
  app: AppWindow,
};

const COLORS: Record<ResourceType, string> = {
  folder: "#0EA5E9",
  obsidian: "#7C3AED",
  url: "#10B981",
  terminal: "#1A1A1A",
  app: "#EC4899",
};

const LABELS: Record<ResourceType, string> = {
  folder: "Dossier",
  obsidian: "Vault Obsidian",
  url: "Lien web",
  terminal: "Terminal",
  app: "Application",
};

export function ResourceIcon({
  type,
  className,
  tinted = false,
}: {
  type: ResourceType;
  className?: string;
  tinted?: boolean;
}) {
  const Icon = ICONS[type];
  return (
    <Icon
      className={className}
      style={tinted ? { color: COLORS[type] } : undefined}
    />
  );
}

export function resourceTypeColor(type: ResourceType): string {
  return COLORS[type];
}

export function resourceTypeLabel(type: ResourceType): string {
  return LABELS[type];
}
