import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { smallSpellbook } from "@/features/shared/testSpellbooks";
import { useCollectionStore } from "@/store/useCollectionStore";
import { DeductSwitch } from "./DeductSwitch";

const KEY = "wizard::Tourney";
const SWITCH_NAME = "Deduct Tourney from your collection";

const renderSwitch = () => {
  render(
    <DeductSwitch
      spellbookKey={KEY}
      counts={smallSpellbook.counts}
      name="Tourney"
    />,
  );
};

beforeEach(() => {
  useCollectionStore.setState({ deducted: {}, deductedFlat: {} });
});

describe("DeductSwitch", () => {
  it("starts off, and moves as soon as it is clicked", async () => {
    renderSwitch();

    const toggle = screen.getByRole("switch", { name: SWITCH_NAME });

    expect(toggle).not.toBeChecked();

    await userEvent.click(toggle);

    expect(toggle).toBeChecked();

    await userEvent.click(toggle);

    expect(toggle).not.toBeChecked();
  });

  it("starts on for a spellbook that is already deducted", () => {
    useCollectionStore.getState().toggleDeduct(KEY, smallSpellbook.counts);
    renderSwitch();

    expect(screen.getByRole("switch", { name: SWITCH_NAME })).toBeChecked();
  });

  it("takes the spellbook's cards off the Collection while it is on", async () => {
    renderSwitch();

    await userEvent.click(screen.getByRole("switch", { name: SWITCH_NAME }));

    expect(useCollectionStore.getState().deductedFlat).toEqual(
      smallSpellbook.counts,
    );
  });
});
