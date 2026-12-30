import { Dialog } from "@/components/dialog/Dialog";
import type { Card } from "@/core/rules/types";
import styles from "./CardDetailModal.module.css";
import { CardDetails } from "./card-row/CardDetails";

interface CardDetailModalProps {
  open: boolean;
  card: Card;
  onClose: () => void;
}

/**
 * Card image and oracle text in a modal, used by the grid view when the player
 * taps a card tile. Renders the same content as the list view's inline
 * expansion, with live tappable keyword links.
 */
export const CardDetailModal = ({
  open,
  card,
  onClose,
}: CardDetailModalProps) => (
  <Dialog
    open={open}
    title={card.name}
    onClose={onClose}
    closeButton={true}
    className={styles.dialog}
  >
    <CardDetails card={card} />
  </Dialog>
);
