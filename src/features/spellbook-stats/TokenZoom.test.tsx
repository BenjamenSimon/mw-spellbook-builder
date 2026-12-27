import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { TokenTracker } from "./TokenTracker";

describe("a token picture", () => {
  it("opens large when pressed", async () => {
    render(<TokenTracker spellbook={{ mageId: "beastmaster", counts: {} }} />);

    await userEvent.click(screen.getByRole("button", { name: "Enlarge Pet" }));

    const dialog = screen.getByRole("dialog", { name: "Pet" });
    expect(dialog.querySelector("img")).toHaveAttribute(
      "src",
      "/tokens/pet.webp",
    );
  });
});
