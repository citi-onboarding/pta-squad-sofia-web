const PATHS: Record<string, string> = {
  "/clientes":
    "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0zM22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8",
  "/pedidos": "M8 4H5v17h14V4h-3M8 2h8v4H8zM8 11h8M8 16h5",
  "/pedidos/novo": "M12 5v14M5 12h14",
  "/aprovacoes": "M9 11l3 3 8-8M20 12v8H4V4h11",
  // The prototype's file icon.
  "/contratos":
    "M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M9 15l2 2 4-4",
  // S3-10: a person with a shield, and a checklist.
  "/usuarios":
    "M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6zM9.5 12.5l2 2 3.5-4",
  "/auditoria":
    "M9 5H6a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1h-3M9 3h6v4H9zM9 12h6M9 16h4",
  "/triagem": "M12 16V4M7 9l5-5 5 5M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3",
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
