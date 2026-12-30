import { useState } from "react";
import { Button } from "@/components/button/Button";
import { Dialog } from "@/components/dialog/Dialog";
import styles from "./CardImages.module.css";
import { Groups, type GroupsProps } from "./Groups";

const TITLE = "Card images";

/**
 * The desktop column is too narrow for card images, so it opens them in a wide
 * dialog to flick through, grouped by type like the rows.
 */
export const CardImages = (props: Omit<GroupsProps, "view">) => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <Button size="small" onClick={() => setIsOpen(true)}>
        {TITLE}
      </Button>
      <Dialog
        open={isOpen}
        title={TITLE}
        onClose={() => setIsOpen(false)}
        closeButton={true}
        className={styles.dialog}
      >
        <Groups {...props} view="grid" />
      </Dialog>
    </>
  );
};
