# Cursor Test Project

A browser-only Mythic chest calculator. Enter base materials and items you already own; it returns the maximum number of Group A / Group B chests and the crafts that get there.

There is no login, database, or saved inventory.

## Stack

- Next.js 16, React 19, TypeScript, Tailwind CSS
- Crafting math runs in the browser (`src/lib/solver.ts`)
- Recipe list is in `src/data/recipes.ts`

## Setup

Requires Node.js 20 or newer.

```bash
npm install
```

## Run

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Test

```bash
npm test
```

Solver tests use Node’s built-in test runner and do not require `node_modules`.

## Production build

```bash
npm run build
npm start
```

## How Calculate works

- Blank fields count as 0.
- Owned items at every tier are used before crafting more of that item.
- **No preference** maximizes total chests.
- A chosen reward maximizes that group first, then spends leftovers on the other group.
- Every chest in a group is treated as a 25% chance at each of that group’s four drops. The result shows expected counts, not a simulated opening.
