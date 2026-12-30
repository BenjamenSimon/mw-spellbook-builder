import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { encodeSpellbook } from "@/core/share-link/spellbookCodec";
import {
  resetSpellbookStore,
  smallSpellbook,
} from "@/features/shared/testSpellbooks";
import { ImportSpellbook } from "./ImportSpellbook";

beforeEach(resetSpellbookStore);

describe("ImportSpellbook", () => {
  it("imports a chosen file, named after the file", async () => {
    const onImported = vi.fn();
    const file = new File([encodeSpellbook(smallSpellbook)], "Friday.txt", {
      type: "text/plain",
    });
    render(<ImportSpellbook onImported={onImported} />);

    await userEvent.click(
      screen.getByRole("button", { name: "Import a spellbook…" }),
    );
    await userEvent.upload(
      screen.getByLabelText("Or choose a .txt file"),
      file,
    );
    await userEvent.click(screen.getByRole("button", { name: "Import" }));

    expect(onImported).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("status")).toHaveTextContent(
      'Saved as "Friday" under Wizard.',
    );
  });
});
