<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project architecture

- Use Cloud-authenticated browser queries with RLS for user-facing product research data; this keeps each founder and participant limited to their own permitted records.
- Keep public shop details in a separate customer-safe profile so private owner and employee data is never exposed through public shop links.
- Keep selection menus on the shared Select component so registration flows inherit the same accessible layering and brand treatment.
- Keep registration text formatting in reusable helpers so uppercase and whitespace rules remain consistent across dynamic form sections.
- Keep entrepreneur product CRUD in its own route and scope every product query to the signed-in owner so the dashboard stays focused and access remains private.
- Keep entrepreneur product media, variations, and inventory tied to the signed-in owner and their parent product, so product management remains private and secure.
- Keep each shop QR code on its permanent public storefront, so customers can browse published products without entering the owner workspace.
- Route signed-in accounts directly to the correct workspace from their account role and business status.
- Normalize email addresses in one reusable helper before all authentication requests so login, verification resend, and password recovery use the same account identity.
- Keep customer commerce records, preferences, and virtual previews scoped to the signed-in customer; expose only customer-safe product, shop, and media details for discovery.
- Record shop and product visits separately from dashboard loads, deduplicated per visitor and day, so entrepreneur analytics reflect customer activity.
- Keep AI Intelligence owner-scoped and evidence-based: distinguish recorded orders from views and carts, and show external-market insights only with dated, verifiable sources.
- Keep entrepreneur operations records private to their shop; display recorded revenue, recorded expenses, and estimated net result as distinct values.
