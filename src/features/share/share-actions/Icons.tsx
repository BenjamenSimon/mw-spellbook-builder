import { FaIcon } from "@/components/fa-icon/FaIcon";

const SHARE_WIDTH = 512;
const SHARE_PATH =
  "M384 192c53 0 96-43 96-96s-43-96-96-96-96 43-96 96c0 5.4 .5 10.8 1.3 16L159.6 184.1c-16.9-15-39.2-24.1-63.6-24.1-53 0-96 43-96 96s43 96 96 96c24.4 0 46.6-9.1 63.6-24.1L289.3 400c-.9 5.2-1.3 10.5-1.3 16 0 53 43 96 96 96s96-43 96-96-43-96-96-96c-24.4 0-46.6 9.1-63.6 24.1L190.7 272c.9-5.2 1.3-10.5 1.3-16s-.5-10.8-1.3-16l129.7-72.1c16.9 15 39.2 24.1 63.6 24.1z";

/** Font Awesome "share-nodes": the share symbol. */
export const ShareIcon = () => <FaIcon width={SHARE_WIDTH} path={SHARE_PATH} />;

const COPY_WIDTH = 448;
const COPY_PATH =
  "M192 0c-35.3 0-64 28.7-64 64l0 256c0 35.3 28.7 64 64 64l192 0c35.3 0 64-28.7 64-64l0-200.6c0-17.4-7.1-34.1-19.7-46.2L370.6 17.8C358.7 6.4 342.8 0 326.3 0L192 0zM64 128c-35.3 0-64 28.7-64 64L0 448c0 35.3 28.7 64 64 64l192 0c35.3 0 64-28.7 64-64l0-16-64 0 0 16-192 0 0-256 16 0 0-64-16 0z";

/** Font Awesome "copy": two stacked pages. */
export const CopyIcon = () => <FaIcon width={COPY_WIDTH} path={COPY_PATH} />;

const DOWNLOAD_WIDTH = 512;
const DOWNLOAD_PATH =
  "M224 32h64v242l73-73 46 46-151 151-151-151 46-46 73 73zM64 424h384v56H64z";

/** An arrow into a tray: save to a file. */
export const DownloadIcon = () => (
  <FaIcon width={DOWNLOAD_WIDTH} path={DOWNLOAD_PATH} />
);

const PRINT_WIDTH = 512;
const PRINT_PATH =
  "M128 32h256v96H128zM64 160h384v192h-64v-64H128v64H64zM160 320h192v160H160z";

/** A printer. */
export const PrintIcon = () => <FaIcon width={PRINT_WIDTH} path={PRINT_PATH} />;
