import { useState } from "react";
import { Button } from "@/components/button/Button";
import { ConfirmDialog } from "@/components/confirm-dialog/ConfirmDialog";
import styles from "./Planner.module.css";
import type { Planner } from "./usePlans";

/** Something that would throw work away, waiting for a yes. */
interface Pending {
  action: "load" | "delete" | "restart";
  name: string;
}

/**
 * Naming and saving the opening, and loading or deleting a saved one. It asks
 * before unsaved work or a saved opening is lost.
 */
export const SavedOpenings = ({ planner }: { planner: Planner }) => {
  const [name, setName] = useState("");
  const [pending, setPending] = useState<Pending | null>(null);
  const isDelete = pending?.action === "delete";

  const run = (next: Pending) => {
    if (next.action === "delete") {
      planner.remove(next.name);
    } else if (next.action === "load") {
      planner.load(next.name);
    } else {
      planner.restart();
    }

    setPending(null);
  };

  const ask = (next: Pending) =>
    next.action === "delete" || planner.isUnsaved
      ? setPending(next)
      : run(next);

  return (
    <div className={styles.saved}>
      <label className={styles.card}>
        Opening name
        <input
          type="text"
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
      </label>
      <Button
        disabled={name.trim() === ""}
        onClick={() => {
          planner.saveAs(name.trim());
          setName("");
        }}
      >
        Save opening
      </Button>
      <Button onClick={() => ask({ action: "restart", name: "" })}>
        Start again
      </Button>
      {planner.names.map((one) => (
        <span key={one} className={styles.entry}>
          <Button
            size="small"
            onClick={() => ask({ action: "load", name: one })}
          >
            Load {one}
          </Button>
          <Button
            size="small"
            onClick={() => ask({ action: "delete", name: one })}
          >
            Delete {one}
          </Button>
        </span>
      ))}
      <ConfirmDialog
        open={pending !== null}
        title={
          isDelete
            ? `Delete ${pending?.name}?`
            : "Replace the opening you are working on?"
        }
        body={
          <p>
            {isDelete ? "The saved opening will be gone." : "It is not saved."}
          </p>
        }
        confirmLabel={isDelete ? "Delete" : "Replace"}
        onConfirm={() => pending && run(pending)}
        onCancel={() => setPending(null)}
      />
    </div>
  );
};
