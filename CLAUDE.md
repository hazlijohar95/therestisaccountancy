# The Rest Is Accountancy

A members' club for Malaysian accountants. Three parts:

- `src/`: the Astro marketing site, plus the club's domain modules in `src/server/`.
- `app/`: the club app, on TanStack Start, deployed as the `better-accountant` Worker.
- `cpe/`: the CPE app, deployed as its own Worker (`therestisaccountancy-cpe`). Read `cpe/README.md` before changing it.

## How we ship

- **Work on `main`, push, and deploy.** There are no pull requests and no review branches yet. When the work is done and verified, commit to `main`, push, and deploy.
- **Commit messages.** Small, clear commits, each one a unit that works on its own. No AI attribution lines.
- **Deploy order.** Deploy the club before CPE when CPE needs something new from the club, such as a method on the `CpeIdentity` entrypoint or a club migration:
  1. `pnpm --dir app run deploy`
  2. `pnpm --dir cpe run deploy`
- **Before pushing,** every check below passes:
  - `pnpm test` at the root (the club)
  - `npx tsc --noEmit` in `app/`
  - `pnpm test` and `npx tsc -b` in `cpe/`
- **UI changes** are checked in a browser against the local dev servers. Run the club with `VITE_LOCAL_SEED=on pnpm dev` in `app/`, then sign in through `/dev-seed?as=team@local.test`. Run CPE with `CLUB_URL=http://localhost:4176 pnpm dev` in `cpe/`.

## The quality bar

Pushing straight to main means the code is the review. Hold it to that standard.

- **Simplest structure that fully solves the problem.** Fewer concepts beats fewer lines. Delete before you add.
- **Clean architecture.** Follow the boundaries already in place:
  - Domain rules are pure functions in `cpe/src/domain/`, or in the club's domain modules in `src/server/`. See `docs/adr/0001`.
  - Workers check everything that crosses a boundary (`cpe/worker/validate.ts`, `isCpeLetter`).
  - The app and the Worker share one typed route table, `cpe/src/domain/routes.ts`.
  - CPE never sends email itself. It asks the club through `src/server/cpe-contract.ts`.
- **Model the domain in types.** Illegal states are unrepresentable. No `any`, no `as unknown as`, no `@ts-ignore`.
- **Migrations are append-only.** A published course version never changes.
- **Dates that decide a CPE year are Malaysian dates** (`MytDate` in `cpe/src/domain/calendar.ts`), never UTC slices.
- **Tests assert behaviour** a user or caller can observe, and sit beside the module they test.
- **Comments only for a why the code cannot show.**
- **MIA rules carry their source** (`cpe/docs/mia-cpe.md`). Don't invent a rule, a number or a legal text. Say what is unknown.
