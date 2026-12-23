import { type DecodedSpellbook, decodeSpellbook } from "./spellbookCodec";

// A run of url-safe base64 long enough to be a spellbook code: the b= value of
// a share link, or a code on its own.
const CODE_RUN = /[A-Za-z0-9_-]{16,}/g;

/**
 * The first spellbook in pasted text or a text file: a share link, a bare code,
 * or a message or saved file holding either. Null when there is none.
 */
export const findSharedSpellbook = (text: string): DecodedSpellbook | null => {
  for (const [candidate] of text.matchAll(CODE_RUN)) {
    const decoded = decodeSpellbook(candidate);

    if (decoded) {
      return decoded;
    }
  }

  return null;
};
