import { Outlet } from "react-router-dom";

export function AppLayout() {
  return (
    <div className="min-h-screen">
      <header className="border-b border-zinc-200 px-6 py-4 dark:border-zinc-800">
        <p className="text-lg font-semibold text-zinc-950 dark:text-zinc-50">
          DistriLux
        </p>
      </header>
      <Outlet />
    </div>
  );
}
