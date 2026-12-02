import { useState } from "react";

import { Alert } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";
import { ColorField } from "@/shared/ui/color-field";
import { DataTable } from "@/shared/ui/data-table";
import type { DataTableColumn } from "@/shared/ui/data-table";
import { EmptyState } from "@/shared/ui/empty-state";
import { LastSyncBadge } from "@/shared/ui/last-sync-badge";
import { ORDER_STATUSES } from "@/shared/ui/order-status";
import { PageHeader } from "@/shared/ui/page-header";
import { Section } from "@/shared/ui/section";
import { Skeleton } from "@/shared/ui/skeleton";
import { StatusBadge } from "@/shared/ui/status-badge";
import { Tag } from "@/shared/ui/tag";
import { TextField } from "@/shared/ui/text-field";
import { useToast } from "@/shared/ui/use-toast";

type Order = {
  id: string;
  customer: string;
  city: string;
  status: string;
  total: string;
};

const ORDERS: Order[] = [
  {
    id: "1042",
    customer: "Construtora Maracatu",
    city: "Recife",
    status: "CREDIT_BLOCKED",
    total: "R$ 11.600,00",
  },
  {
    id: "1041",
    customer: "Elétrica Boa Viagem e Materiais de Construção Ltda",
    city: "Jaboatão dos Guararapes",
    status: "INVOICED",
    total: "R$ 985,50",
  },
  {
    id: "1040",
    customer: "Distribuidora Capibaribe",
    city: "Olinda",
    status: "AWAITING_FINANCE",
    total: "R$ 1.385.614,00",
  },
];

// An email address is the usual long text without spaces.
const LONG_TEXT =
  "financeiro.construtoramaracatuengenhariaeincorporacoes@empresa.com.br";

const LONG_COLUMNS: DataTableColumn<Order>[] = [
  { key: "customer", header: LONG_TEXT, render: () => LONG_TEXT },
];

function LongText() {
  return (
    <div className="grid gap-md">
      <Button>{LONG_TEXT}</Button>
      <Button disabled disabledReason={LONG_TEXT}>
        Enviar
      </Button>
      <TextField label={LONG_TEXT} helpText={LONG_TEXT} error={LONG_TEXT} />
      <div>
        <Tag>{LONG_TEXT}</Tag>
      </div>
      <ColorField label={LONG_TEXT} value="R$ 1,00">
        <p className="relative mt-sm text-small">{LONG_TEXT}</p>
      </ColorField>
      <DataTable
        caption="Texto longo"
        columns={LONG_COLUMNS}
        rows={ORDERS.slice(0, 1)}
        getRowKey={getOrderId}
        emptyState={EMPTY_ORDERS}
      />
    </div>
  );
}

const COLUMNS: DataTableColumn<Order>[] = [
  { key: "customer", header: "Cliente", render: (order) => order.customer },
  {
    key: "city",
    header: "Cidade",
    render: (order) => order.city,
    secondary: true,
  },
  {
    key: "status",
    header: "Status",
    render: (order) => <StatusBadge status={order.status} />,
  },
  {
    key: "total",
    header: "Total",
    render: (order) => order.total,
    align: "right",
  },
];

const EMPTY_ORDERS = {
  title: "Nenhum pedido ainda",
  description: "Os pedidos que você enviar aparecem aqui.",
};

function getOrderId(order: Order) {
  return order.id;
}

function Orders() {
  const [opened, setOpened] = useState<string>();

  return (
    <div className="grid gap-xl">
      <DataTable
        caption="Pedidos de exemplo"
        columns={COLUMNS}
        rows={ORDERS}
        getRowKey={getOrderId}
        emptyState={EMPTY_ORDERS}
        onRowClick={(order) => setOpened(order.customer)}
      />
      {opened ? (
        <p className="text-small text-muted">Aberto: {opened}</p>
      ) : null}
      <DataTable
        caption="Pedidos carregando"
        columns={COLUMNS}
        rows={[]}
        getRowKey={getOrderId}
        emptyState={EMPTY_ORDERS}
        loading
      />
    </div>
  );
}

function Messages() {
  const { showSuccess, showFailure } = useToast();

  return (
    <div className="flex flex-wrap gap-md">
      <Button onClick={() => showSuccess("Rascunho salvo")}>
        Mostrar sucesso
      </Button>
      <Button
        onClick={() =>
          showFailure(
            "O ERP não respondeu. Tente de novo; o pedido não será duplicado.",
          )
        }
      >
        Mostrar falha
      </Button>
      <Button
        onClick={() =>
          showFailure(
            "O ERP recusou o pedido da Construtora Maracatu de Engenharia e Incorporações Ltda porque 12 produtos estão inativos. Abra o pedido, retire os itens marcados e envie de novo.",
          )
        }
      >
        Mostrar falha longa
      </Button>
    </div>
  );
}

export function DesignSystemPieces() {
  return (
    <>
      <Section title="Botões">
        <div className="flex flex-wrap items-center gap-md">
          <Button variant="primary">Enviar ao ERP</Button>
          <Button variant="navy">Tentar de novo</Button>
          <Button>Salvar e sair</Button>
          <Button variant="danger">Cancelar pedido</Button>
          <Button variant="primary" size="large">
            Entrar
          </Button>
          <Button variant="primary" loading>
            Enviando ao ERP…
          </Button>
          <Button variant="primary" disabled>
            Enviar sem motivo
          </Button>
          <Button
            variant="primary"
            disabled
            disabledReason="Revise 2 linhas para liberar"
          >
            Enviar com motivo
          </Button>
        </div>
      </Section>

      <Section title="Campos">
        <div className="grid gap-lg tablet:grid-cols-2">
          <TextField label="E-mail" type="email" />
          <TextField
            label="Senha"
            type="password"
            helpText="10 caracteres ou mais, com maiúscula, número e caractere especial"
          />
          <TextField
            label="E-mail com erro"
            type="email"
            defaultValue="ana@"
            error="Informe um e-mail válido"
          />
          <TextField label="Campo desabilitado" defaultValue="C0001" disabled />
        </div>
      </Section>

      <Section title="Avisos">
        <div className="grid gap-md tablet:grid-cols-2">
          <Alert tone="attention" title="Passa do limite em R$ 3.200,00">
            Disponível R$ 8.400,00 · total R$ 11.600,00.
          </Alert>
          <Alert
            tone="error"
            title="O ERP não respondeu"
            actions={
              <>
                <Button variant="navy">Reenviar</Button>
                <Button>Sair</Button>
              </>
            }
          >
            O rascunho está salvo. Tentar de novo não duplica o pedido.
          </Alert>
          <Alert tone="ok" title="Contrato salvo">
            Vale a partir de 01/12/2026.
          </Alert>
          <Alert tone="info" title="Sua sessão expirou">
            Entre de novo para continuar.
          </Alert>
        </div>
      </Section>

      <Section title="Estado vazio">
        <EmptyState
          {...EMPTY_ORDERS}
          action={<Button variant="primary">Novo pedido</Button>}
        />
      </Section>

      <Section title="Carregando">
        <div className="grid gap-sm">
          <Skeleton className="h-8 w-40" />
          <Skeleton />
          <Skeleton className="h-4 w-3/4" />
        </div>
      </Section>

      <Section title="Tabela">
        <Orders />
      </Section>

      <Section title="Cabeçalho de página">
        <div className="grid gap-2xl">
          <PageHeader
            variant="entry"
            title="Portal de Pedidos"
            description="Entre com o e-mail da empresa."
          />
          <PageHeader
            eyebrow="Pedidos acima do limite"
            title="Aprovações"
            description="Dois pedidos esperam decisão."
            actions={<Button>Atualizar</Button>}
          />
        </div>
      </Section>

      <Section title="Etiquetas">
        <div className="flex flex-wrap gap-sm">
          <Tag>fonte: planilha</Tag>
          <Tag>Provisório</Tag>
          <Tag>Aditivo</Tag>
        </div>
      </Section>

      <Section title="Bloco de cor">
        <div className="grid gap-md">
          <ColorField label="Limite disponível" value="R$ 22.000,00" />
          <ColorField label="Faturamento da semana" value="R$ 1.385.614,00" />
          <ColorField label="Faturamento do mês" value="R$ 9.999.999,99" />
        </div>
      </Section>

      <Section title="Status do pedido">
        <ul className="grid gap-sm tablet:grid-cols-3">
          {[...Object.keys(ORDER_STATUSES), "ON_HOLD"].map((status) => (
            <li key={status}>
              <StatusBadge status={status} />
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Atualizado em">
        <ul className="grid gap-sm">
          <li>
            <LastSyncBadge lastSyncAt="2026-12-01T12:50:00Z" />
          </li>
          <li>
            <LastSyncBadge lastSyncAt={null} />
          </li>
        </ul>
      </Section>

      <Section title="Mensagens">
        <Messages />
      </Section>

      <Section title="Texto longo">
        <LongText />
      </Section>
    </>
  );
}
