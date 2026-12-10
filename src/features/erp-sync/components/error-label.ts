// The API records the errors of a run in English (describeSyncError and the
// jobs of src/app/scheduler). What is not here is shown as received.
const HTTP: Record<string, string> = {
  "429": "Limite de uso do ERP (429)",
  "503": "ERP fora do ar (503)",
};

type Format = [RegExp, (match: string[]) => string];

// Operation names such as "listCustomers" are left out of the translation.
const FORMATS: Format[] = [
  [
    /^\w+ failed with (\d+)\.$/,
    ([, status = ""]) => HTTP[status] ?? `ERP respondeu com erro (${status})`,
  ],
  [/^\w+ could not reach the ERP\.$/, () => "ERP fora do ar (sem conexão)"],
  [/^ERP request limit reached; /, () => "Limite de uso do ERP"],
  [/^\w+ took longer than \d+ ms\.$/, () => "ERP demorou demais a responder"],
  [
    /^\w+ returned data that doesn't match the ERP contract\.$/,
    () => "ERP enviou dados fora do formato esperado",
  ],
  [/^\w+ reports \d+ pages, /, () => "ERP informou páginas demais"],
  [
    /^\w+ changed from \d+ to \d+ pages /,
    () => "Os dados do ERP mudaram durante a leitura",
  ],
  [
    /^\w+ returned (\d+) of (\d+) items\.$/,
    ([, got, total]) => `ERP enviou dados incompletos (${got} de ${total})`,
  ],
  [
    /^ERP_API_KEY is not set\.$/,
    () => "Chave de acesso ao ERP não configurada",
  ],
  [
    /^The ERP returned no \w+; nothing was marked\.$/,
    () => "ERP não enviou nenhum registro; nada foi marcado",
  ],
  [
    /^(\w+) is not a valid date \(/,
    ([, field]) => `ERP enviou uma data inválida (${field})`,
  ],
  [
    /^(\w+) is not a valid date-time /,
    ([, field]) => `ERP enviou data e hora inválidas (${field})`,
  ],
  [
    /^(\w+) must be integer cents\.$/,
    ([, field]) => `ERP enviou um valor inválido (${field})`,
  ],
  [
    /^Database error (\w+) \(/,
    ([, code]) => `Erro no banco de dados (${code})`,
  ],
  [/^Database rejected the data \(/, () => "O banco de dados recusou os dados"],
  [
    /^Unexpected sync error \((\w+)\)\.$/,
    ([, name]) => `Erro inesperado (${name})`,
  ],
  [/^Unexpected sync error\.$/, () => "Erro inesperado"],
  [/^1 contract failed$/, () => "1 contrato falhou"],
  [/^(\d+) contracts failed$/, ([, count]) => `${count} contratos falharam`],
];

function translate(message: string): string {
  for (const [pattern, write] of FORMATS) {
    const match = pattern.exec(message);
    if (match) return write([...match]);
  }
  return message;
}

const ENTITIES: Record<string, string> = {
  customers: "clientes",
  products: "produtos",
  receivables: "títulos",
};

// A job joins "entity: message" with "; ", which some messages also contain.
const NEXT_PART = /; (?=(?:customers|products|receivables): )/;
const PART = /^(customers|products|receivables): (.*)$/;

const list = new Intl.ListFormat("pt-BR", { type: "conjunction" });
const capitalized = (word: string) =>
  word.charAt(0).toUpperCase() + word.slice(1);

export function errorLabel(message: string): string {
  const parts = message.split(NEXT_PART).map((part) => PART.exec(part));
  if (!parts.every((part) => part !== null)) return translate(message);

  const failures = parts.map(([, entity = "", text = ""]) => ({
    name: ENTITIES[entity] ?? entity,
    reason: translate(text),
  }));
  const [first] = failures;
  if (first && failures.every(({ reason }) => reason === first.reason)) {
    return `${first.reason} em ${list.format(failures.map(({ name }) => name))}`;
  }
  return failures
    .map(({ name, reason }) => `${capitalized(name)}: ${reason}`)
    .join("; ");
}
