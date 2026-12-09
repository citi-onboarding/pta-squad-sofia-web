import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ColorField } from "./color-field";
import { PageHeader } from "./page-header";
import { Section } from "./section";
import { Tag } from "./tag";

describe("PageHeader", () => {
  it("has the main heading, the eyebrow, the sentence, and the actions", () => {
    render(
      <PageHeader
        title="Aprovações"
        eyebrow="Pedidos acima do limite"
        description="Decida antes das 17h."
        actions={<button>Atualizar</button>}
      />,
    );

    expect(
      screen.getByRole("heading", { level: 1, name: "Aprovações" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Pedidos acima do limite")).toBeInTheDocument();
    expect(screen.getByText("Decida antes das 17h.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Atualizar" })).toBeVisible();
  });

  it("leaves no empty element without the optional parts", () => {
    const { container } = render(<PageHeader title="Pedidos" />);

    expect(screen.getByRole("heading", { level: 1 })).toBeInTheDocument();
    expect(container.querySelectorAll(":empty")).toHaveLength(0);
    expect(container.querySelectorAll("p")).toHaveLength(0);
  });
});

describe("Section", () => {
  it("is named by its title and keeps the action on the same line", () => {
    render(
      <Section title="Títulos em aberto" action={<a href="#all">Ver todos</a>}>
        <p>conteúdo</p>
      </Section>,
    );
    const section = screen.getByRole("region", { name: "Títulos em aberto" });

    expect(within(section).getByRole("heading", { level: 2 })).toBeVisible();
    expect(
      within(section).getByRole("link", { name: "Ver todos" }),
    ).toBeVisible();
    expect(within(section).getByText("conteúdo")).toBeInTheDocument();
  });

  it("leaves no empty element without an action", () => {
    const { container } = render(<Section title="Pedidos">texto</Section>);

    expect(screen.getByRole("region", { name: "Pedidos" })).toBeInTheDocument();
    expect(container.querySelectorAll(":empty")).toHaveLength(0);
  });

  it("keeps two sections with the same title apart", () => {
    render(
      <>
        <Section title="Pedidos">a</Section>
        <Section title="Pedidos">b</Section>
      </>,
    );

    const ids = screen
      .getAllByRole("heading", { level: 2 })
      .map((heading) => heading.id);
    expect(new Set(ids).size).toBe(2);
  });
});

describe("Tag", () => {
  it("shows the source of a value", () => {
    render(<Tag>fonte: planilha</Tag>);

    expect(screen.getByText("fonte: planilha")).toBeInTheDocument();
  });
});

describe("ColorField", () => {
  it("shows the label, the number, and what comes with it", () => {
    const { container } = render(
      <ColorField label="Limite disponível" value="R$ 22.000,00">
        <p>Atualizado agora</p>
      </ColorField>,
    );

    expect(screen.getByText("Limite disponível")).toBeInTheDocument();
    expect(screen.getByText("R$ 22.000,00")).toHaveClass("tabular-nums");
    expect(screen.getByText("Atualizado agora")).toBeInTheDocument();
    expect(container.querySelectorAll('[aria-hidden="true"]')).toHaveLength(1);
  });
});
