import { useState } from "react";
import styles from "./Planner.module.css";

interface NumberFieldProps {
  label: string;
  value: number;
  /** Whether a minus sign can be typed. */
  signed?: boolean;
  onChange: (value: number) => void;
}

// A whole number, or the start of one, so a minus sign can be typed first.
const PARTIAL_NUMBER = /^-?\d*$/;

/** A small labelled box for a whole number. */
export const NumberField = ({
  label,
  value,
  signed = false,
  onChange,
}: NumberFieldProps) => {
  const [typed, setTyped] = useState<string | null>(null);

  return (
    <label className={styles.number}>
      {label}
      <input
        type="text"
        inputMode={signed ? "text" : "numeric"}
        value={typed ?? String(value)}
        onFocus={(event) => event.target.select()}
        onChange={(event) => {
          const next = event.target.value;

          if (PARTIAL_NUMBER.test(next)) {
            setTyped(next);
            onChange(Number(next) || 0);
          }
        }}
        onBlur={() => setTyped(null)}
      />
    </label>
  );
};
