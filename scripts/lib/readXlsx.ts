import { XMLParser } from "fast-xml-parser";
import { unzipSync } from "fflate";

// An .xlsx file is a zip of XML parts. This reads only what the card list needs:
// the values of a sheet's cells, as rows and columns counted from A1.

/** A cell's value; null when it is empty or holds an error. */
export type CellValue = string | number | boolean | null;

type XmlText = string | { "#text"?: string };

/** A string is one run of text, or several where the formatting changes. */
interface XmlString {
  t?: XmlText;
  r?: { t?: XmlText }[];
}

interface XmlCell {
  "@_r": string;
  "@_t"?: string;
  v?: XmlText;
  is?: XmlString;
}

interface XmlRow {
  "@_r": string;
  c?: XmlCell[];
}

interface XmlSheet {
  "@_name": string;
  "@_r:id": string;
}

interface XmlRelationship {
  "@_Id": string;
  "@_Target": string;
}

const ARRAY_PATHS = new Set([
  "workbook.sheets.sheet",
  "Relationships.Relationship",
  "sst.si",
  "sst.si.r",
  "worksheet.sheetData.row",
  "worksheet.sheetData.row.c",
  "worksheet.sheetData.row.c.is.r",
]);

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "@_",
  parseTagValue: false,
  parseAttributeValue: false,
  trimValues: false,
  // Also decodes numbered references such as &#10;.
  htmlEntities: true,
  isArray: (_name, jpath) => ARRAY_PATHS.has(String(jpath)),
});

// Excel writes characters XML cannot hold as _x000D_ and the like.
const ESCAPED_CHARACTER = /_x([0-9A-Fa-f]{4})_/g;
const COLUMN_LETTERS = /^[A-Z]+/;
const LETTERS_IN_ALPHABET = 26;
const BEFORE_LETTER_A = "A".charCodeAt(0) - 1;
const HEXADECIMAL = 16;

const textOf = (node: XmlText | undefined): string =>
  (typeof node === "string" ? node : (node?.["#text"] ?? "")).replace(
    ESCAPED_CHARACTER,
    (_match, code: string) =>
      String.fromCharCode(Number.parseInt(code, HEXADECIMAL)),
  );

const stringOf = (value: XmlString | undefined): string =>
  value?.r ? value.r.map((run) => textOf(run.t)).join("") : textOf(value?.t);

/** The column of a cell reference, from 0: A1 is 0 and AA1 is 26. */
const columnOf = (reference: string): number =>
  [...(COLUMN_LETTERS.exec(reference)?.[0] ?? "")].reduce(
    (column, letter) =>
      column * LETTERS_IN_ALPHABET + letter.charCodeAt(0) - BEFORE_LETTER_A,
    0,
  ) - 1;

const cellValue = (cell: XmlCell, shared: readonly string[]): CellValue => {
  const type = cell["@_t"];

  if (type === "inlineStr") {
    return stringOf(cell.is);
  }

  if (cell.v === undefined || type === "e") {
    return null;
  }

  const text = textOf(cell.v);

  if (type === "s") {
    return shared[Number(text)] ?? null;
  }

  if (type === "str") {
    return text;
  }

  return type === "b" ? text === "1" : Number(text);
};

const rowsOf = (
  rows: readonly XmlRow[],
  shared: readonly string[],
): CellValue[][] => {
  const table: CellValue[][] = [];

  for (const row of rows) {
    const values: CellValue[] = [];

    for (const cell of row.c ?? []) {
      values[columnOf(cell["@_r"])] = cellValue(cell, shared);
    }

    // Rows and cells the file leaves out are empty, not missing.
    table[Number(row["@_r"]) - 1] = Array.from(
      values,
      (value) => value ?? null,
    );
  }

  return Array.from(table, (values) => values ?? []);
};

/** Reads the named sheets of a workbook. It stops when one is not there. */
export const readSheets = (
  archive: Uint8Array,
  names: readonly string[],
): Map<string, CellValue[][]> => {
  const files = unzipSync(archive);
  const decoder = new TextDecoder();
  const part = (path: string) => {
    const bytes = files[path];

    return bytes ? parser.parse(decoder.decode(bytes)) : null;
  };
  const sheets: XmlSheet[] = part("xl/workbook.xml")?.workbook.sheets.sheet;
  const links: XmlRelationship[] = part("xl/_rels/workbook.xml.rels")
    ?.Relationships.Relationship;
  const strings: XmlString[] = part("xl/sharedStrings.xml")?.sst.si ?? [];
  const shared = strings.map(stringOf);

  return new Map(
    names.map((name) => {
      const id = sheets?.find((sheet) => sheet["@_name"] === name)?.["@_r:id"];
      const target = links?.find((link) => link["@_Id"] === id)?.["@_Target"];
      const path = target?.startsWith("/") ? target.slice(1) : `xl/${target}`;
      const sheet = part(path);

      if (!sheet) {
        throw new Error(`The workbook has no sheet called "${name}"`);
      }

      return [name, rowsOf(sheet.worksheet.sheetData.row ?? [], shared)];
    }),
  );
};
