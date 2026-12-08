import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { UploadArea } from "../components/upload-area";

const CHOOSE = "Arraste o documento aqui ou clique para escolher";

function setup(props: Partial<Parameters<typeof UploadArea>[0]> = {}) {
  const onFileSelect = vi.fn();
  render(<UploadArea onFileSelect={onFileSelect} {...props} />);
  return { onFileSelect, user: userEvent.setup() };
}

function fileInput() {
  const input = document.querySelector<HTMLInputElement>('input[type="file"]');
  if (!input) throw new Error("file input missing");
  return input;
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("UploadArea", () => {
  it("shows the prototype's call to action, formats and limits", () => {
    setup();

    expect(screen.getByRole("button", { name: CHOOSE })).toBeVisible();
    expect(
      screen.getByText("PDF, JPG ou PNG · até 10 MB e 10 páginas"),
    ).toBeVisible();
  });

  it("names the button with all of its visible text and describes it with the limits", () => {
    setup();

    const button = screen.getByRole("button", { name: CHOOSE });
    // WCAG 2.5.3 (axe label-content-name-mismatch): no visible text inside
    // the button may be left out of its name.
    expect(button.textContent).toBe(CHOOSE);
    expect(button).toHaveAccessibleDescription(
      "PDF, JPG ou PNG · até 10 MB e 10 páginas",
    );
  });

  it("hints PDF, JPEG and PNG without refusing other files itself", () => {
    setup();

    expect(fileInput()).toHaveAttribute(
      "accept",
      ".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png",
    );
    expect(fileInput()).not.toHaveAttribute("multiple");
  });

  it.each([["{Enter}"], [" "]])(
    "opens the file chooser with %s on the focused area",
    async (key) => {
      const { user } = setup();
      const click = vi.spyOn(fileInput(), "click");

      screen.getByRole("button", { name: CHOOSE }).focus();
      await user.keyboard(key);

      expect(click).toHaveBeenCalledOnce();
    },
  );

  it("sends a chosen file once", async () => {
    const { onFileSelect, user } = setup();
    const photo = new File(["jpeg"], "pedido.jpg", { type: "image/jpeg" });

    await user.upload(fileInput(), photo);

    expect(onFileSelect).toHaveBeenCalledExactlyOnceWith(photo);
  });

  it("lets the same file be chosen again after a refusal", async () => {
    const { onFileSelect, user } = setup();
    const pdf = new File(["%PDF-"], "contrato.pdf", {
      type: "application/pdf",
    });

    await user.upload(fileInput(), pdf);
    await user.upload(fileInput(), pdf);

    expect(onFileSelect).toHaveBeenCalledTimes(2);
  });

  it("sends the first dropped file", () => {
    const { onFileSelect } = setup();
    const first = new File(["%PDF-"], "a.pdf", { type: "application/pdf" });
    const second = new File(["%PDF-"], "b.pdf", { type: "application/pdf" });

    fireEvent.drop(screen.getByRole("button", { name: CHOOSE }), {
      dataTransfer: { files: [first, second] },
    });

    expect(onFileSelect).toHaveBeenCalledExactlyOnceWith(first);
  });

  it("ignores choices and drops while a document is being read", async () => {
    const { onFileSelect, user } = setup({ disabled: true });
    const pdf = new File(["%PDF-"], "a.pdf", { type: "application/pdf" });

    expect(screen.getByRole("button", { name: CHOOSE })).toBeDisabled();
    fireEvent.drop(screen.getByRole("button", { name: CHOOSE }), {
      dataTransfer: { files: [pdf] },
    });
    await user.upload(fileInput(), pdf);

    expect(onFileSelect).not.toHaveBeenCalled();
  });
});
