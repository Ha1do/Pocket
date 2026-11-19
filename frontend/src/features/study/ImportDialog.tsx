import { FileUp } from "lucide-react";
import { useRef, useState } from "react";
import { useImportIcs } from "../../api/study";
import type { ImportItem, ImportResult } from "../../api/types";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { CheckField } from "../../components/ui/Field";
import { Modal } from "../../components/ui/Modal";
import { useToast } from "../../components/ui/Toast";
import { useI18n } from "../../i18n/i18n";
import { cx } from "../../lib/cx";
import { dayShort, shortTime } from "../../lib/dates";
import { capitalize } from "../../lib/text";
import styles from "./Study.module.css";

/** Pick a timetable .ics -> preview what will be created -> import. */
export function ImportDialog({ onClose }: { onClose: () => void }) {
  const { t, dateLocale } = useI18n();
  const f = t.importIcs;
  const importIcs = useImportIcs();
  const toast = useToast();
  const fileInput = useRef<HTMLInputElement>(null);
  const [ics, setIcs] = useState<string | null>(null);
  const [fileName, setFileName] = useState("");
  const [preview, setPreview] = useState<ImportResult | null>(null);
  const [removeUnlinked, setRemoveUnlinked] = useState(false);

  const pick = async (file: File | undefined) => {
    if (!file) return;
    const text = await file.text();
    setFileName(file.name);
    setIcs(text);
    setPreview(null);
    importIcs.mutate(
      { ics: text, apply: false, removeUnlinked: false },
      {
        onSuccess: setPreview,
        onError: (err) => toast({ message: err.message, tone: "error" }),
      },
    );
  };

  const submit = () => {
    if (!ics || !preview) return;
    importIcs.mutate(
      { ics, apply: true, removeUnlinked },
      {
        onSuccess: (result) => {
          toast({ message: f.done(result.newClasses, result.newSubjects) });
          onClose();
        },
        onError: (err) => toast({ message: err.message, tone: "error" }),
      },
    );
  };

  // Group the preview by subject, keeping the file's day/time order inside each group
  const groups = new Map<string, ImportItem[]>();
  preview?.items.forEach((item) => {
    const key = item.subjectCode ?? item.subjectName;
    groups.set(key, [...(groups.get(key) ?? []), item]);
  });
  const canImport = !!preview && (preview.newClasses > 0 || (removeUnlinked && preview.unlinkedClasses > 0));

  return (
    <Modal
      open
      onClose={onClose}
      title={f.title}
      onSubmit={submit}
      footer={
        <>
          <span style={{ flex: 1 }} />
          <Button variant="ghost" onClick={onClose}>
            {t.common.cancel}
          </Button>
          <Button variant="primary" type="submit" disabled={!canImport} loading={importIcs.isPending && !!preview}>
            {f.submit(preview?.newClasses ?? 0)}
          </Button>
        </>
      }
    >
      <p className={styles.metricNote}>{f.hint}</p>

      <input
        ref={fileInput}
        type="file"
        accept=".ics,text/calendar"
        hidden
        onChange={(e) => void pick(e.target.files?.[0])}
      />
      <Button icon={<FileUp />} onClick={() => fileInput.current?.click()} loading={importIcs.isPending && !preview}>
        {fileName || f.pickFile}
      </Button>

      {preview && (
        <>
          <p className={styles.semesterPreview}>
            {[
              f.summary(preview.newSubjects, preview.newClasses),
              preview.duplicates > 0 && f.duplicates(preview.duplicates),
              preview.skippedEvents > 0 && f.skipped(preview.skippedEvents),
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
          {preview.newClasses === 0 && <p className={styles.metricNote}>{f.nothingNew}</p>}

          <div className={styles.importList}>
            {[...groups.values()].map((items) => {
              const first = items[0]!;
              return (
                <div key={first.subjectCode ?? first.subjectName} className={styles.importGroup}>
                  <div className={styles.importSubject}>
                    <span className={styles.listTitle}>{first.subjectName}</span>
                    {first.subjectCode && <span className={styles.code}>{first.subjectCode}</span>}
                    <Badge tone={first.newSubject ? "success" : "neutral"}>
                      {first.newSubject ? f.newSubject : f.existingSubject}
                    </Badge>
                  </div>
                  {items.map((item) => (
                    <div
                      key={`${item.dayOfWeek}${item.startTime}`}
                      className={cx(styles.importRow, item.status === "DUPLICATE" && styles.importDuplicate)}
                    >
                      <span className={styles.importTime}>
                        {capitalize(dayShort(item.dayOfWeek, dateLocale))} {shortTime(item.startTime)}–
                        {shortTime(item.endTime)}
                      </span>
                      <span className={styles.listMeta}>
                        {[item.typeLabel ?? (item.classType && t.classType[item.classType]), item.location]
                          .filter(Boolean)
                          .join(" · ")}
                      </span>
                      {item.status === "DUPLICATE" && <Badge>{f.duplicate}</Badge>}
                    </div>
                  ))}
                </div>
              );
            })}
          </div>

          {preview.unlinkedClasses > 0 && (
            <CheckField
              label={f.removeUnlinked(preview.unlinkedClasses)}
              hint={f.removeUnlinkedHint}
              checked={removeUnlinked}
              onChange={setRemoveUnlinked}
            />
          )}
        </>
      )}
    </Modal>
  );
}
