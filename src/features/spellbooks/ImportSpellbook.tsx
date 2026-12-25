import { type ChangeEvent, useState } from "react";
import { Button } from "@/components/button/Button";
import styles from "./ImportSpellbook.module.css";
import {
  type ImportOutcome,
  importSharedSpellbook,
} from "./importSharedSpellbook";

const TXT_ENDING = /\.txt$/i;

/**
 * The import form's state: the pasted or chosen text, the name to save it
 * under, and how the last try went.
 */
const useImportForm = (onImported: () => void) => {
  const [text, setText] = useState("");
  const [name, setName] = useState("");
  const [outcome, setOutcome] = useState<ImportOutcome | null>(null);

  const readFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];

    if (file) {
      setText(await file.text());
      setName(file.name.replace(TXT_ENDING, ""));
      setOutcome(null);
    }
  };

  const submit = () => {
    const result = importSharedSpellbook(text, name);

    setOutcome(result);

    if (result.saved) {
      setText("");
      setName("");
      onImported();
    }
  };

  return { text, setText, name, setName, outcome, readFile, submit };
};

const OutcomeNote = ({ outcome }: { outcome: ImportOutcome }) => (
  <div role="status" className={styles.outcome}>
    <p>{outcome.message}</p>
    {outcome.problems.length > 0 ? (
      <ul>
        {outcome.problems.map((problem) => (
          <li key={problem}>{problem}</li>
        ))}
      </ul>
    ) : null}
  </div>
);

/**
 * Brings in a spellbook someone shared, from a pasted link or code or from a
 * .txt file, and saves it under its mage so it can be switched on to deduct.
 */
export const ImportSpellbook = ({ onImported }: { onImported: () => void }) => {
  const [isOpen, setIsOpen] = useState(false);
  const form = useImportForm(onImported);

  if (!isOpen) {
    return (
      <Button className={styles.open} onClick={() => setIsOpen(true)}>
        Import a spellbook…
      </Button>
    );
  }

  return (
    <div className={styles.form}>
      <label className={styles.field}>
        Share link, code or saved text
        <textarea
          rows={3}
          value={form.text}
          onChange={(event) => form.setText(event.target.value)}
        />
      </label>
      <label className={styles.field}>
        Or choose a .txt file
        <input type="file" accept=".txt,text/plain" onChange={form.readFile} />
      </label>
      <label className={styles.field}>
        Name to save it as
        <input
          type="text"
          value={form.name}
          onChange={(event) => form.setName(event.target.value)}
        />
      </label>
      <Button variant="primary" onClick={form.submit}>
        Import
      </Button>
      {form.outcome ? <OutcomeNote outcome={form.outcome} /> : null}
    </div>
  );
};
