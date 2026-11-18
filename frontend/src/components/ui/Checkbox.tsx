import { Check } from "lucide-react";
import type { CSSProperties } from "react";
import { cx } from "../../lib/cx";
import styles from "./Checkbox.module.css";

interface CheckboxProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  /** Ring color, e.g. the task priority color. */
  color?: string;
}

/** Round "complete" checkbox used on tasks. */
export function Checkbox({ checked, onChange, label, color }: CheckboxProps) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      className={cx(styles.box, checked && styles.checked)}
      style={color ? ({ "--ring": color } as CSSProperties) : undefined}
      onClick={(e) => {
        e.stopPropagation();
        onChange(!checked);
      }}
    >
      <Check strokeWidth={3} />
    </button>
  );
}
