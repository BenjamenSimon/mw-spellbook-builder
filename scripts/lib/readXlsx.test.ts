import { strToU8, zipSync } from "fflate";
import { readSheets } from "./readXlsx";

const WORKBOOK = `<?xml version="1.0" encoding="utf-8"?>
<workbook xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets>
    <sheet name="Cards" sheetId="1" r:id="rId2"/>
  </sheets>
</workbook>`;

const LINKS = `<?xml version="1.0" encoding="utf-8"?>
<Relationships>
  <Relationship Id="rId2" Target="worksheets/sheet1.xml"/>
</Relationships>`;

const STRINGS = `<?xml version="1.0" encoding="utf-8"?>
<sst>
  <si><t>Name</t></si>
  <si><r><t xml:space="preserve">Acid </t></r><r><t>Ball</t></r></si>
  <si><t>Bear &amp; Wolf&#10;second_x000D_line</t></si>
</sst>`;

const SHEET = `<?xml version="1.0" encoding="utf-8"?>
<worksheet>
  <sheetData>
    <row r="1"><c r="A1" t="s"><v>0</v></c><c r="AA1"><v>1</v></c></row>
    <row r="3">
      <c r="B3" t="s"><v>1</v></c>
      <c r="C3" t="s"><v>2</v></c>
      <c r="D3" t="b"><v>1</v></c>
      <c r="E3" t="e"><v>#N/A</v></c>
      <c r="F3" t="str"><f>A1</f><v>007</v></c>
      <c r="G3" t="inlineStr"><is><t>inline</t></is></c>
      <c r="H3" s="1"/>
    </row>
  </sheetData>
</worksheet>`;

const workbook = zipSync({
  "xl/workbook.xml": strToU8(WORKBOOK),
  "xl/_rels/workbook.xml.rels": strToU8(LINKS),
  "xl/sharedStrings.xml": strToU8(STRINGS),
  "xl/worksheets/sheet1.xml": strToU8(SHEET),
});

// Column AA is past Z; column D starts the third row's mixed types.
const COLUMN_AA = 26;
const COLUMN_D = 3;
const ROW_COUNT = 3;

const rows = () => readSheets(workbook, ["Cards"]).get("Cards") ?? [];

describe("readSheets", () => {
  it("places each cell by its reference, past column Z", () => {
    const [first] = rows();

    expect(first?.[0]).toBe("Name");
    expect(first?.[1]).toBeNull();
    expect(first?.[COLUMN_AA]).toBe(1);
  });

  it("keeps the rows the file leaves out as empty rows", () => {
    expect(rows()).toHaveLength(ROW_COUNT);
    expect(rows()[1]).toEqual([]);
  });

  it("joins formatted runs and decodes what XML cannot hold", () => {
    const third = rows()[2];

    expect(third?.[1]).toBe("Acid Ball");
    expect(third?.[2]).toBe("Bear & Wolf\nsecond\rline");
  });

  it("reads booleans, errors, formula text, inline text and blanks", () => {
    expect(rows()[2]?.slice(COLUMN_D)).toEqual([
      true,
      null,
      "007",
      "inline",
      null,
    ]);
  });

  it("stops on a sheet the workbook does not have", () => {
    expect(() => readSheets(workbook, ["Mages"])).toThrow('"Mages"');
  });
});
