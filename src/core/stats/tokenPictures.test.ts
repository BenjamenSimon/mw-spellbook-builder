import { existsSync } from "node:fs";
import path from "node:path";
import { PICTURED_TOKENS, tokenFile, tokenPictures } from "./tokenPictures";

const RUNE_COUNT = 5;

describe("token pictures", () => {
  it("has a file for every pictured token", () => {
    for (const name of PICTURED_TOKENS) {
      expect(existsSync(path.join("public", tokenFile(name))), name).toBe(true);
    }
  });

  it("shows all five runes beside the Warlord's rune markers", () => {
    expect(tokenPictures("Rune")).toHaveLength(RUNE_COUNT);
  });

  it("shows no picture rather than a guess without a single marker", () => {
    expect(tokenPictures("Compass")).toEqual([]);
  });
});
