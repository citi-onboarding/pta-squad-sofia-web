## Context

The API returns every number already computed in integer cents. `DESIGN.md`
asks for the number as the hero, values right-aligned with tabular figures,
and sections with a title rule.

## Decisions

1. **Feature `src/features/dashboard`.** API calls with Zod schemas, query
   options, and two components: `WeeklyDashboard` and `OverdueCustomers`.
   Pages in `src/app/routes` mount them.
2. **Week picker.** "Semana anterior" and "Próxima semana" buttons move by
   seven days from the week the API returned; "Semana atual" goes back to
   the API default. The query key holds the chosen week.
3. **Change.** Reais with a sign and percent with one decimal in pt-BR;
   `null` percent shows "—".
4. **Overdue list.** A `DataTable` ordered as the API sends it; the seller
   filter is a select filled from `sellers`; choosing a row shows the
   customer's overdue titles in a section below the list.
5. **Access.** `/painel` and `/painel/atraso` for `SALES_MANAGER` only, both in
   the sidebar menu. On the phone the manager's five tabs are already full
   (S3-03), so both go to the account menu with `tab: false`, like the
   customers at risk (S3-07).

## Risks / Trade-offs

- [Finance loses `/painel`] It was a placeholder; RN-08 makes the dashboard
  the manager's only.
