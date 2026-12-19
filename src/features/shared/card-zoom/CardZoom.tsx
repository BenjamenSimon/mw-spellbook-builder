import { Dialog } from "@/components/dialog/Dialog";
import styles from "./CardZoom.module.css";

interface CardZoomProps {
  open: boolean;
  title: string;
  image: string;
  alt: string;
  /** A short note under the image. */
  caption?: string;
  /** A wall card, printed sideways. */
  landscape?: boolean;
  onClose: () => void;
}

/**
 * A card image at its full size, with an optional note under it, in a dialog
 * closed with the X in its corner.
 */
export const CardZoom = ({
  open,
  title,
  image,
  alt,
  caption,
  landscape = false,
  onClose,
}: CardZoomProps) => (
  <Dialog
    open={open}
    title={title}
    onClose={onClose}
    closeButton={true}
    className={styles.dialog}
  >
    <img
      className={styles.image}
      src={image}
      alt={alt}
      data-landscape={landscape}
    />
    {caption ? <p className={styles.caption}>{caption}</p> : null}
  </Dialog>
);
