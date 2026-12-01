import { createBrowserRouter } from "react-router-dom";
import type { RouteObject } from "react-router-dom";

import { AppLayout } from "./routes/app-layout";
import { HomePage } from "./routes/home-page";
import { NotFoundPage } from "./routes/not-found-page";
import { RouteErrorPage } from "./routes/route-error-page";

const developmentRoutes: RouteObject[] = import.meta.env.DEV
  ? [
      {
        path: "/design-system",
        lazy: async () => {
          const { DesignSystemPage } =
            await import("./routes/design-system-page");

          return { Component: DesignSystemPage };
        },
        HydrateFallback: () => null,
      },
    ]
  : [];

export const routes: RouteObject[] = [
  ...developmentRoutes,
  {
    path: "/",
    element: <AppLayout />,
    errorElement: <RouteErrorPage />,
    children: [
      { index: true, element: <HomePage /> },
      { path: "*", element: <NotFoundPage /> },
    ],
  },
];

export const router = createBrowserRouter(routes);
