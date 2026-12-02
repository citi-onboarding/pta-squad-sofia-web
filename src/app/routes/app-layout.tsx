import { Outlet } from "react-router-dom";

export function AppLayout() {
  return (
    <div className="min-h-screen">
      <header className="border-b border-rule px-6 py-4">
        <p className="text-lg font-semibold text-primary">DistriLux</p>
      </header>
      <Outlet />
    </div>
  );
}
