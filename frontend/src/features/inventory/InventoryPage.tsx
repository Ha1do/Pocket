import { Plus, Refrigerator, Search } from "lucide-react";
import { useMemo, useState } from "react";
import { useConsumeItem, useInventory, useRestoreItem } from "../../api/inventory";
import type { InventoryItem, StorageLocation } from "../../api/types";
import { Page } from "../../components/layout/Page";
import { Button } from "../../components/ui/Button";
import { EmptyState, ErrorState, LoadingState } from "../../components/ui/EmptyState";
import { Segmented } from "../../components/ui/Segmented";
import { useToast } from "../../components/ui/Toast";
import { useI18n } from "../../i18n/i18n";
import { expiryState } from "./expiry";
import { InventoryCard } from "./InventoryCard";
import { InventoryForm } from "./InventoryForm";
import styles from "./InventoryPage.module.css";

type StorageFilter = "ALL" | StorageLocation;
type OwnerFilter = "all" | "mine" | "shared";

const STORAGES: StorageLocation[] = ["FRIDGE", "FREEZER", "PANTRY", "OTHER"];

export function InventoryPage() {
  const query = useInventory();
  const consume = useConsumeItem();
  const restore = useRestoreItem();
  const toast = useToast();
  const { t } = useI18n();
  const i18n = t.inventory;

  const [storage, setStorage] = useState<StorageFilter>("ALL");
  const [owner, setOwner] = useState<OwnerFilter>("all");
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<InventoryItem | "new" | null>(null);

  const items = useMemo(() => query.data ?? [], [query.data]);

  const visible = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return items.filter(
      (item) =>
        (storage === "ALL" || item.storage === storage) &&
        (owner === "all" || item.shared === (owner === "shared")) &&
        (!needle || item.name.toLowerCase().includes(needle) || item.notes?.toLowerCase().includes(needle)),
    );
  }, [items, storage, owner, search]);

  const expired = items.filter((i) => expiryState(i) === "expired").length;
  const soon = items.filter((i) => expiryState(i) === "soon").length;

  const subtitle = [i18n.items(items.length), soon > 0 && i18n.expiringSoon(soon), expired > 0 && i18n.expired(expired)]
    .filter(Boolean)
    .join(" · ");

  const onConsume = (item: InventoryItem) =>
    consume.mutate(item.id, {
      onSuccess: () =>
        toast({
          message: i18n.usedUpToast(item.name),
          actionLabel: t.common.undo,
          onAction: () => restore.mutate(item.id),
        }),
      onError: (err) => toast({ message: err.message, tone: "error" }),
    });

  const count = (s: StorageLocation) => items.filter((i) => i.storage === s).length;

  return (
    <Page
      title={i18n.title}
      subtitle={subtitle}
      actions={
        <Button variant="primary" icon={<Plus />} onClick={() => setEditing("new")}>
          {i18n.addItem}
        </Button>
      }
      toolbar={
        <>
          <Segmented
            ariaLabel={i18n.storage}
            value={storage}
            onChange={setStorage}
            options={[
              { value: "ALL", label: `${i18n.all} ${items.length}` },
              ...STORAGES.filter((s) => count(s) > 0 || s === "FRIDGE").map((s) => ({
                value: s,
                label: `${t.storage[s]} ${count(s)}`,
              })),
            ]}
          />
          <Segmented
            ariaLabel={i18n.owner}
            value={owner}
            onChange={setOwner}
            options={[
              { value: "all", label: i18n.everyone },
              { value: "mine", label: i18n.mine },
              { value: "shared", label: i18n.shared },
            ]}
          />
          <label className={styles.search}>
            <Search aria-hidden />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={i18n.search}
              aria-label={i18n.searchLabel}
            />
          </label>
        </>
      }
    >
      {query.error ? (
        <ErrorState error={query.error} onRetry={() => void query.refetch()} />
      ) : query.isPending ? (
        <LoadingState />
      ) : items.length === 0 ? (
        <EmptyState
          icon={<Refrigerator />}
          title={i18n.emptyTitle}
          action={
            <Button variant="primary" icon={<Plus />} onClick={() => setEditing("new")}>
              {i18n.addFirst}
            </Button>
          }
        >
          {i18n.emptyText}
        </EmptyState>
      ) : visible.length === 0 ? (
        <EmptyState icon={<Search />} title={i18n.noMatchesTitle}>
          {i18n.noMatchesText}
        </EmptyState>
      ) : (
        <div className={styles.grid}>
          {visible.map((item) => (
            <InventoryCard key={item.id} item={item} onOpen={setEditing} onConsume={onConsume} />
          ))}
        </div>
      )}

      {editing && <InventoryForm item={editing === "new" ? null : editing} onClose={() => setEditing(null)} />}
    </Page>
  );
}
