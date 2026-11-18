import { addDays, addMonths } from "date-fns";
import { Trash2, User, Users } from "lucide-react";
import { useState } from "react";
import { ApiError } from "../../api/client";
import { useDeleteInventoryItem, useSaveInventoryItem } from "../../api/inventory";
import type { InventoryInput, InventoryItem, StorageLocation } from "../../api/types";
import { Button } from "../../components/ui/Button";
import { Field, FieldRow, Input, Textarea } from "../../components/ui/Field";
import { Modal } from "../../components/ui/Modal";
import { Segmented } from "../../components/ui/Segmented";
import { useToast } from "../../components/ui/Toast";
import { useI18n } from "../../i18n/i18n";
import { toISODate, todayISO } from "../../lib/dates";
import styles from "./InventoryForm.module.css";
import { StorageIcon } from "./StorageIcon";

const STORAGES: StorageLocation[] = ["FRIDGE", "FREEZER", "PANTRY", "OTHER"];

/** Same order as the translated labels in t.inventoryForm.presets */
const EXPIRY_PRESETS = [
  () => addDays(new Date(), 3),
  () => addDays(new Date(), 7),
  () => addDays(new Date(), 14),
  () => addMonths(new Date(), 1),
  () => addMonths(new Date(), 6),
];

export function InventoryForm({ item, onClose }: { item: InventoryItem | null; onClose: () => void }) {
  const { t } = useI18n();
  const f = t.inventoryForm;
  const [name, setName] = useState(item?.name ?? "");
  const [storage, setStorage] = useState<StorageLocation>(item?.storage ?? "FRIDGE");
  const [quantity, setQuantity] = useState(item?.quantity != null ? String(item.quantity) : "");
  const [unit, setUnit] = useState(item?.unit ?? "");
  const [owner, setOwner] = useState<"mine" | "shared">(item?.shared ? "shared" : "mine");
  const [purchasedOn, setPurchasedOn] = useState(item?.purchasedOn ?? todayISO());
  const [expiresOn, setExpiresOn] = useState(item?.expiresOn ?? "");
  const [notes, setNotes] = useState(item?.notes ?? "");
  const [errors, setErrors] = useState<Record<string, string>>({});

  const save = useSaveInventoryItem();
  const remove = useDeleteInventoryItem();
  const toast = useToast();

  const submit = () => {
    if (!name.trim()) {
      setErrors({ name: f.nameRequired });
      return;
    }
    const input: InventoryInput = {
      name: name.trim(),
      storage,
      quantity: quantity.trim() === "" ? null : Number(quantity.replace(",", ".")),
      unit: unit.trim() || null,
      shared: owner === "shared",
      purchasedOn: purchasedOn || null,
      expiresOn: expiresOn || null,
      notes: notes.trim() || null,
    };
    if (input.quantity !== null && Number.isNaN(input.quantity)) {
      setErrors({ quantity: f.notANumber });
      return;
    }
    save.mutate(
      { id: item?.id, input },
      {
        onSuccess: () => {
          toast({ message: item ? f.updated : f.added(input.name) });
          onClose();
        },
        onError: (err) => {
          if (err instanceof ApiError && Object.keys(err.fieldErrors).length) setErrors(err.fieldErrors);
          else toast({ message: err.message, tone: "error" });
        },
      },
    );
  };

  const onDelete = () => {
    if (!item || !confirm(f.confirmDelete(item.name))) return;
    remove.mutate(item.id, {
      onSuccess: () => {
        toast({ message: f.deleted });
        onClose();
      },
    });
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={item ? f.editTitle : f.newTitle}
      onSubmit={submit}
      footer={
        <>
          {item && (
            <Button variant="danger" icon={<Trash2 />} onClick={onDelete} loading={remove.isPending}>
              {t.common.delete}
            </Button>
          )}
          <span style={{ flex: 1 }} />
          <Button variant="ghost" onClick={onClose}>
            {t.common.cancel}
          </Button>
          <Button variant="primary" type="submit" loading={save.isPending}>
            {item ? t.common.save : t.common.add}
          </Button>
        </>
      }
    >
      <Field label={f.name} error={errors.name}>
        {(id) => (
          <Input
            id={id}
            autoFocus
            value={name}
            placeholder={f.namePlaceholder}
            aria-invalid={!!errors.name}
            onChange={(e) => {
              setName(e.target.value);
              setErrors({});
            }}
          />
        )}
      </Field>

      <Field label={f.where}>
        {() => (
          <Segmented
            ariaLabel={f.where}
            fullWidth
            value={storage}
            onChange={setStorage}
            options={STORAGES.map((s) => ({
              value: s,
              label: (
                <>
                  <StorageIcon storage={s} />
                  {t.storage[s]}
                </>
              ),
            }))}
          />
        )}
      </Field>

      <Field label={f.whose}>
        {() => (
          <Segmented
            ariaLabel={f.whose}
            fullWidth
            value={owner}
            onChange={setOwner}
            options={[
              { value: "mine", label: (<><User /> {f.mine}</>) },
              { value: "shared", label: (<><Users /> {f.shared}</>) },
            ]}
          />
        )}
      </Field>

      <FieldRow>
        <Field label={f.quantity} error={errors.quantity}>
          {(id) => (
            <Input id={id} inputMode="decimal" value={quantity} placeholder="1" onChange={(e) => setQuantity(e.target.value)} />
          )}
        </Field>
        <Field label={f.unit} error={errors.unit}>
          {(id) => (
            <>
              <Input id={id} list="units" value={unit} placeholder={f.unitPlaceholder} onChange={(e) => setUnit(e.target.value)} />
              <datalist id="units">
                {f.units.map((u) => (
                  <option key={u} value={u} />
                ))}
              </datalist>
            </>
          )}
        </Field>
      </FieldRow>

      <FieldRow>
        <Field label={f.boughtOn}>
          {(id) => <Input id={id} type="date" value={purchasedOn} onChange={(e) => setPurchasedOn(e.target.value)} />}
        </Field>
        <Field label={f.bestBefore} error={errors.expiresOn}>
          {(id) => <Input id={id} type="date" value={expiresOn} onChange={(e) => setExpiresOn(e.target.value)} />}
        </Field>
      </FieldRow>
      <div className={styles.presets}>
        {EXPIRY_PRESETS.map((date, i) => (
          <button key={i} type="button" className={styles.preset} onClick={() => setExpiresOn(toISODate(date()))}>
            {f.presets[i]}
          </button>
        ))}
        {expiresOn && (
          <button type="button" className={styles.preset} onClick={() => setExpiresOn("")}>
            {f.noDate}
          </button>
        )}
      </div>

      <Field label={t.common.notes}>
        {(id) => (
          <Textarea id={id} rows={2} value={notes} placeholder={f.notesPlaceholder} onChange={(e) => setNotes(e.target.value)} />
        )}
      </Field>
    </Modal>
  );
}
