import type { InventoryItem } from "../../api/types";
import type { BadgeTone } from "../../components/ui/Badge";
import type { Messages } from "../../i18n/en";
import { daysFromToday } from "../../lib/dates";

export type ExpiryState = "expired" | "soon" | "ok" | "none";

/** Items expiring within this many days are flagged. */
export const SOON_DAYS = 2;

export function expiryState(item: Pick<InventoryItem, "expiresOn">): ExpiryState {
  if (!item.expiresOn) return "none";
  const days = daysFromToday(item.expiresOn);
  if (days < 0) return "expired";
  if (days <= SOON_DAYS) return "soon";
  return "ok";
}

export function expiryLabel(expiresOn: string, t: Messages): string {
  const days = daysFromToday(expiresOn);
  const i = t.inventory;
  if (days < -1) return i.expiredDaysAgo(-days);
  if (days === -1) return i.expiredYesterday;
  if (days === 0) return i.expiresToday;
  if (days === 1) return i.expiresTomorrow;
  if (days < 14) return i.daysLeft(days);
  if (days < 60) return i.weeksLeft(Math.round(days / 7));
  return i.monthsLeft(Math.round(days / 30));
}

export const EXPIRY_TONE: Record<ExpiryState, BadgeTone> = {
  expired: "danger",
  soon: "warning",
  ok: "success",
  none: "neutral",
};
