import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Skeleton } from "./skeleton";

describe("Skeleton", () => {
  it("is hidden from screen readers and takes the shape of the screen", () => {
    const { container } = render(<Skeleton className="h-4 w-40" />);
    const block = container.firstElementChild;

    expect(block).toHaveAttribute("aria-hidden", "true");
    expect(block).toHaveClass("h-4", "w-40");
    expect(block).toBeEmptyDOMElement();
  });

  it("has no shimmer", () => {
    const { container } = render(<Skeleton />);

    expect(container.firstElementChild).not.toBeNull();
    expect(container.innerHTML).not.toMatch(/animate|transition/);
  });
});
