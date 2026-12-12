import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Modal } from "./Modal";

const setup = () =>
  render(
    <>
      <button>outside</button>
      <Modal title="Test dialog" onClose={vi.fn()}>
        <button>first</button>
        <button>last</button>
      </Modal>
    </>
  );

describe("Modal focus handling", () => {
  it("focuses the first control when it opens", () => {
    setup();
    expect(screen.getByRole("button", { name: "first" })).toHaveFocus();
  });

  it("wraps Tab from the last control back to the first", async () => {
    setup();
    screen.getByRole("button", { name: "last" }).focus();
    await userEvent.tab();
    expect(screen.getByRole("button", { name: "first" })).toHaveFocus();
  });

  it("wraps Shift+Tab from the first control to the last", async () => {
    setup();
    await userEvent.tab({ shift: true });
    expect(screen.getByRole("button", { name: "last" })).toHaveFocus();
  });

  it("closes when the backdrop is clicked", async () => {
    const onClose = vi.fn();
    render(<Modal title="T" onClose={onClose}><button>x</button></Modal>);
    const backdrop = screen.getByRole("dialog").parentElement as HTMLElement;
    await userEvent.pointer({ keys: "[MouseLeft]", target: backdrop });
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});