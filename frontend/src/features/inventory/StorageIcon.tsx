import { Archive, Package, Refrigerator, Snowflake } from "lucide-react";
import type { StorageLocation } from "../../api/types";

const ICONS = {
  FRIDGE: Refrigerator,
  FREEZER: Snowflake,
  PANTRY: Archive,
  OTHER: Package,
} satisfies Record<StorageLocation, unknown>;

export function StorageIcon({ storage, className }: { storage: StorageLocation; className?: string }) {
  const Icon = ICONS[storage];
  return <Icon className={className} aria-hidden />;
}
