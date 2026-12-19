# Repository Guidelines

## Project Structure & Module Organization

This is a small Node.js/Express application. `server.js` starts the app and mounts API routers from `routes/`; shared business logic lives in `lib/`; `config.js` contains shop, tax, inventory, and coupon settings. The browser interface is in `public/` (`index.html`, `js/app.js`, `css/style.css`). `data/db.json` is the file-backed application store, and `docs/` contains project documentation and diagrams. No test directory or test files are present.

## Build, Test, and Development Commands

- `npm start` runs `node server.js` and starts the local server (port 3000 unless `PORT` is set).
- `npm test` is currently a placeholder that exits with “Error: no test specified”; it does not run tests.

Install dependencies using the repository’s package manifest and lockfile if one is added. Do not treat a successful placeholder test command as validation.

## Coding Style & Naming Conventions

Follow the existing CommonJS JavaScript style: two-space indentation, single-quoted strings, semicolons, and `var` declarations. Use lowercase, descriptive filenames such as `pricing.js`; export shared functions from `lib/` and keep HTTP request handling in the appropriate router. Preserve existing response shapes and round currency values consistently. There is no configured formatter or linter, so keep changes focused and consistent with nearby code.

## Testing Guidelines

There is no test framework, test script, or coverage requirement configured. For changes to pricing, tax, inventory, or ledger behavior, add focused automated tests when introducing a test setup; cover boundary conditions such as coupon limits, GST slabs, stock limits, and Khata credit limits. Until then, document manual verification steps in the change description. Do not claim `npm test` validates the application.

## Commit & Pull Request Guidelines

No Git history is available here to establish a commit-message convention. Use short imperative commit subjects (for example, `Fix GST slab lookup`). Pull requests should explain the behavior change, list affected routes or modules, describe verification performed, and include screenshots for visible UI changes. Call out any changes to `data/db.json` or configuration explicitly.

## Security & Configuration Tips

Keep credentials and deployment-specific values out of source control. `data/db.json` contains operational records; avoid committing customer or transaction data. Changes to coupon or tax configuration can alter stored-versus-invoice totals, so describe their impact clearly.
