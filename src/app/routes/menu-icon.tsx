const PATHS: Record<string, string> = {
  // The prototype's grid icon, for "Início" (S3-09).
  "/": "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z",
  "/clientes":
    "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0zM22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8",
  "/pedidos": "M8 4H5v17h14V4h-3M8 2h8v4H8zM8 11h8M8 16h5",
  "/pedidos/novo": "M12 5v14M5 12h14",
  "/aprovacoes": "M9 11l3 3 8-8M20 12v8H4V4h11",
  // The prototype's file icon.
  "/contratos":
    "M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M9 15l2 2 4-4",
  "/triagem": "M12 16V4M7 9l5-5 5 5M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3",
  // The prototype's database and refresh icons (S3-09).
  "/carga-do-historico":
    "M12 3c4.4 0 8 1.3 8 3s-3.6 3-8 3-8-1.3-8-3 3.6-3 8-3zM4 6v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3",
  "/sincronizacao":
    "M3 12a9 9 0 0 1 15.5-6.2L21 8M21 3v5h-5M21 12a9 9 0 0 1-15.5 6.2L3 16M3 21v-5h5",
};
const DEFAULT_PATH = "M4 6h16M4 12h16M4 18h16";

type MenuIconProps = {
  path: string;
};

export function MenuIcon({ path }: MenuIconProps) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="size-5 shrink-0"
    >
      <path d={PATHS[path] ?? DEFAULT_PATH} />
    </svg>
  );
}
