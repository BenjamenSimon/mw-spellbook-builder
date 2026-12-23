import { FaIcon } from "@/components/fa-icon/FaIcon";

const SAVE_WIDTH = 448;
const SAVE_PATH =
  "M64 32C28.7 32 0 60.7 0 96L0 416c0 35.3 28.7 64 64 64l320 0c35.3 0 64-28.7 64-64l0-242.7c0-17-6.7-33.3-18.7-45.3L352 50.7C340 38.7 323.7 32 306.7 32L64 32zm0 96c0-17.7 14.3-32 32-32l192 0c17.7 0 32 14.3 32 32l0 64c0 17.7-14.3 32-32 32L96 224c-17.7 0-32-14.3-32-32l0-64zM224 288a64 64 0 1 1 0 128 64 64 0 1 1 0-128z";

/** Font Awesome "floppy-disk": save. */
export const SaveIcon = () => <FaIcon width={SAVE_WIDTH} path={SAVE_PATH} />;

const LOAD_WIDTH = 576;
const LOAD_PATH =
  "M88.7 223.8L0 375.8 0 96C0 60.7 28.7 32 64 32l117.5 0c17 0 33.3 6.7 45.3 18.7l26.5 26.5c12 12 28.3 18.7 45.3 18.7L416 96c35.3 0 64 28.7 64 64l0 32-336 0c-22.8 0-43.8 12.1-55.3 31.8zm27.6 16.1C122.1 230 132.6 224 144 224l400 0c11.5 0 22 6.1 27.7 16.1s5.7 22.2-.1 32.1l-112 192C453.9 474 443.4 480 432 480L32 480c-11.5 0-22-6.1-27.7-16.1s-5.7-22.2 .1-32.1l112-192z";

/** Font Awesome "folder-open": load a saved spellbook. */
export const LoadIcon = () => <FaIcon width={LOAD_WIDTH} path={LOAD_PATH} />;

const SWAP_WIDTH = 512;
const SWAP_PATH =
  "M352 48l128 112-128 112v-72H32v-80h320zM160 240L32 352l128 112v-72h320v-80H160z";

/** Two opposing arrows: swap. */
export const SwapIcon = () => <FaIcon width={SWAP_WIDTH} path={SWAP_PATH} />;
