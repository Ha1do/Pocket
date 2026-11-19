import { Plus } from "lucide-react";
import { useState } from "react";
import { useSaveTask } from "../../api/tasks";
import type { TaskInput, TaskPriority } from "../../api/types";
import { useToast } from "../../components/ui/Toast";
import styles from "./QuickAdd.module.css";

/**
 * Type-and-Enter task creation. Trailing "!" marks raise the priority:
 * "Buy milk !!" -> HIGH, "Pay rent !!!" -> URGENT.
 */
function parse(text: string): { title: string; priority: TaskPriority } {
  const match = text.match(/\s*(!{2,3})\s*$/);
  const bangs = match?.[1]?.length ?? 0;
  const priority: TaskPriority = bangs === 3 ? "URGENT" : bangs === 2 ? "HIGH" : "MEDIUM";
  return { title: match ? text.slice(0, match.index).trim() : text.trim(), priority };
}

export function QuickAdd({ placeholder, defaults }: { placeholder: string; defaults: Partial<TaskInput> }) {
  const [text, setText] = useState("");
  const save = useSaveTask();
  const toast = useToast();

  return (
    <form
      className={styles.form}
      onSubmit={(e) => {
        e.preventDefault();
        const { title, priority } = parse(text);
        if (!title) return;
        save.mutate(
          {
            input: {
              title,
              priority,
              status: "TODO",
              notes: null,
              plannedDate: null,
              startTime: null,
              endTime: null,
              dueDate: null,
              dueTime: null,
              location: null,
              assessmentId: null,
              ...defaults,
            },
          },
          {
            onSuccess: () => setText(""),
            onError: (err) => toast({ message: err.message, tone: "error" }),
          },
        );
      }}
    >
      <Plus className={styles.icon} aria-hidden />
      <input
        className={styles.input}
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        disabled={save.isPending}
      />
    </form>
  );
}
