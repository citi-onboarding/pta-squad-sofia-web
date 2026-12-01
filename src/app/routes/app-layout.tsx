import { Outlet } from "react-router-dom";

export function AppLayout() {
  return (
    <div className="min-h-screen">
      <header className="border-b border-zinc-200 px-6 py-4">
        <p className="text-lg font-semibold text-zinc-950">DistriLux</p>
      </header>
      <Outlet />
    </div>
  );
}
