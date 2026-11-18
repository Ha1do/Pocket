import { formatDistanceToNowStrict, parseISO } from "date-fns";
import { Check, Clock, User, Users } from "lucide-react";
import type { InventoryItem } from "../../api/types";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { useI18n } from "../../i18n/i18n";
import { cx } from "../../lib/cx";
import { todayISO } from "../../lib/dates";
import { EXPIRY_TONE, expiryLabel, expiryState } from "./expiry";
import styles from "./InventoryCard.module.css";
import { StorageIcon } from "./StorageIcon";

function formatQuantity(item: InventoryItem) {
  if (item.quantity === null) return null;
  const n = Number(item.quantity);
  return `${Number.isInteger(n) ? n : n.toFixed(2).replace(/0$/, "")}${item.unit ? ` ${item.unit}` : ""}`;
}

interface InventoryCardProps {
  item: InventoryItem;
  onOpen: (item: InventoryItem) => void;
  onConsume: (item: InventoryItem) => void;
}

export function InventoryCard({ item, onOpen, onConsume }: InventoryCardProps) {
  const { t, dateLocale } = useI18n();
  const state = expiryState(item);
  const quantity = formatQuantity(item);

  const bought = !item.purchasedOn
    ? null
    : item.purchasedOn === todayISO()
      ? t.inventory.boughtToday
      : t.inventory.bought(
          formatDistanceToNowStrict(parseISO(item.purchasedOn), { addSuffix: true, unit: "day", locale: dateLocale }),
        );

  return (
    <article
      className={cx(styles.card, styles[state])}
      role="button"
      tabIndex={0}
      onClick={() => onOpen(item)}
      onKeyDown={(e) => e.key === "Enter" && onOpen(item)}
    >
      <div className={styles.top}>
        <span className={styles.storage} title={t.storage[item.storage]}>
          <StorageIcon storage={item.storage} />
        </span>
        <div className={styles.heading}>
          <h3 className={styles.name}>{item.name}</h3>
          {quantity && <span className={styles.quantity}>{quantity}</span>}
        </div>
        {item.shared ? (
          <Badge icon={<Users />} title={t.inventory.sharedTitle}>
            {t.inventory.shared}
          </Badge>
        ) : (
          <Badge tone="accent" icon={<User />} title={t.inventory.mineTitle}>
            {t.inventory.mine}
          </Badge>
        )}
      </div>

      <div className={styles.meta}>
        {item.expiresOn ? (
          <Badge tone={EXPIRY_TONE[state]} icon={<Clock />}>
            {expiryLabel(item.expiresOn, t)}
          </Badge>
        ) : (
          <span className={styles.muted}>{t.inventory.noExpiry}</span>
        )}
        {bought && <span className={styles.muted}>{bought}</span>}
      </div>

      {item.notes && <p className={styles.notes}>{item.notes}</p>}

      <div className={styles.actions}>
        <Button
          size="sm"
          variant="secondary"
          icon={<Check />}
          onClick={(e) => {
            e.stopPropagation();
            onConsume(item);
          }}
        >
          {t.inventory.usedUp}
        </Button>
      </div>
    </article>
  );
}
