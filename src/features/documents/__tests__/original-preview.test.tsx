import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { OriginalPreview } from "../components/original-preview";

// jsdom has no object URLs: count the ones created and released.
let created: Blob[] = [];
const create = vi.fn((blob: Blob) => {
  created.push(blob);
  return `blob:http://localhost/${created.length}`;
});
const revoke = vi.fn();

beforeEach(() => {
  // Reset here: the previous test's cleanup releases its address after
  // its own afterEach hooks.
  created = [];
  create.mockClear();
  revoke.mockClear();
  vi.stubGlobal(
    "URL",
    Object.assign(URL, { createObjectURL: create, revokeObjectURL: revoke }),
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
});

const pdf = new Blob(["%PDF-"], { type: "application/pdf" });
const jpeg = new Blob(["jpeg"], { type: "image/jpeg" });
const png = new Blob(["png"], { type: "image/png" });

describe("OriginalPreview", () => {
  it("shows a PDF in a titled iframe with a blob address", () => {
    render(<OriginalPreview file={pdf} filename="contrato-palmares.pdf" />);

    const frame = screen.getByTitle("Prévia de contrato-palmares.pdf");
    expect(frame.tagName).toBe("IFRAME");
    expect(frame).toHaveAttribute("src", "blob:http://localhost/1#view=FitH");
    expect(created).toEqual([pdf]);
  });

  it("fits the PDF to the width and opens the same file in a new tab", async () => {
    const opened = vi.fn();
    vi.stubGlobal("open", opened);
    render(<OriginalPreview file={pdf} filename="contrato-palmares.pdf" />);

    await userEvent.click(
      screen.getByRole("button", { name: "Abrir PDF em tela cheia" }),
    );
    expect(opened).toHaveBeenCalledWith(
      "blob:http://localhost/1",
      "_blank",
      "noopener",
    );
    expect(created).toEqual([pdf]);
  });

  it("offers no full screen button for a photo", () => {
    render(<OriginalPreview file={jpeg} filename="pedido.jpg" />);

    expect(
      screen.queryByRole("button", { name: "Abrir PDF em tela cheia" }),
    ).toBeNull();
  });

  it.each([
    ["JPEG", jpeg, "pedido.jpg"],
    ["PNG", png, "pedido.png"],
  ])(
    "shows a %s photo in an image with alternative text",
    (_label, file, name) => {
      render(<OriginalPreview file={file} filename={name} />);

      const image = screen.getByRole("img", { name: `Foto enviada: ${name}` });
      expect(image).toHaveAttribute("src", "blob:http://localhost/1");
      expect(screen.queryByTitle(`Prévia de ${name}`)).toBeNull();
    },
  );

  it("shows the file name, which wraps instead of widening the screen", () => {
    const long = `${"pedido-construtora-maracatu-".repeat(6)}final.pdf`;
    render(<OriginalPreview file={pdf} filename={long} />);

    expect(screen.getByText(long)).toHaveClass("wrap-anywhere");
  });

  it("releases the address when the original is replaced and when it leaves", () => {
    const { rerender, unmount } = render(
      <OriginalPreview file={pdf} filename="a.pdf" />,
    );

    rerender(<OriginalPreview file={jpeg} filename="b.jpg" />);
    expect(revoke).toHaveBeenCalledWith("blob:http://localhost/1");
    expect(screen.getByRole("img")).toHaveAttribute(
      "src",
      "blob:http://localhost/2",
    );

    unmount();
    expect(revoke).toHaveBeenCalledWith("blob:http://localhost/2");
    expect(revoke).toHaveBeenCalledTimes(2);
  });
});
