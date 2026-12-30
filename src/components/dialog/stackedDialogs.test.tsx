import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Dialog } from "./Dialog";

describe("a dialog over a dialog", () => {
  it("keeps Tab moving through the one on top", async () => {
    render(
      <>
        <Dialog open={true} title="Under" onClose={vi.fn()}>
          <button type="button">below</button>
        </Dialog>
        <Dialog open={true} title="Over" onClose={vi.fn()}>
          <button type="button">first</button>
          <button type="button">second</button>
        </Dialog>
      </>,
    );
    screen.getByRole("button", { name: "first" }).focus();

    await userEvent.tab();

    expect(screen.getByRole("button", { name: "second" })).toHaveFocus();
  });
});
