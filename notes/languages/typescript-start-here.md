---
title: TypeScript — Start Here
slug: typescript-start-here
description: Install Bun, use Mental Gym's root TypeScript project, and run and strictly type-check a small tested program.
category: Languages
order: -4
status: stable
kind: concept
tags:
  - typescript
  - foundations
---

# TypeScript — Start Here

TypeScript adds a static type checker to JavaScript. The types help before the program runs; JavaScript values still decide what happens at runtime.

This repository already has a Bun package at its root. Use that package for the compiler and Bun types, and keep your first exercise in the gitignored `build/scratch/` directory so it does not become site or solution code.

## Install the tools

Install Bun using the [official Bun installation guide](https://bun.sh/docs/installation). The repository declares TypeScript as a development dependency, so you do not need a separate global TypeScript install. The [TypeScript download page](https://www.typescriptlang.org/download/) explains the project-local installation model.

Open a terminal at the Mental Gym repository root, then install and verify the declared tools:

```sh
cd /path/to/mental-gym
bun install
bun --version
./node_modules/.bin/tsc --version
```

The root is the directory containing `package.json` and `tsconfig.json`. These examples were checked with Bun 1.3.11 and the repository's local TypeScript 7.0.2; your installed Bun version may differ.

## Create a scratch program

The repository ignores `build/`, so it is a safe place for disposable practice files. From the repository root:

```sh
mkdir -p build/scratch
```

Create `build/scratch/ts_first.ts`:

```ts
export function normalizeScores(scores: readonly number[]): number[] {
  if (scores.length === 0) {
    throw new Error("scores must not be empty");
  }

  const maximum = Math.max(...scores);
  if (!Number.isFinite(maximum) || maximum <= 0) {
    throw new Error("maximum score must be positive");
  }

  return scores.map((score) => Math.round((score / maximum) * 100) / 100);
}

if (import.meta.main) {
  console.log(normalizeScores([2, 3, 4]));
}
```

Create `build/scratch/ts_first.test.ts`:

```ts
import { expect, test } from "bun:test";

import { normalizeScores } from "./ts_first.ts";

test("normalizes positive scores against the maximum", () => {
  expect(normalizeScores([2, 3, 4])).toEqual([0.5, 0.75, 1]);
});

test("rejects an empty score list", () => {
  expect(() => normalizeScores([])).toThrow("must not be empty");
});
```

Run the program and its focused test from the **repository root**:

```sh
bun run build/scratch/ts_first.ts
bun test build/scratch/ts_first.test.ts
```

Expected program output:

```text
[ 0.5, 0.75, 1 ]
```

The test command should report `2 pass` and `0 fail`. Bun's [test runner documentation](https://bun.sh/docs/test) describes the `bun:test` API and filename discovery rules.

## Type-check the scratch files

Bun can execute `.ts` files by transpiling away their type syntax. A successful `bun run` or `bun test` does **not** prove that the TypeScript checker accepted the code. Run the repository's file-level check script separately:

```sh
bun run typecheck:file build/scratch/ts_first.ts build/scratch/ts_first.test.ts
```

No output and exit status `0` means both scratch files passed strict checking. `typecheck:file` invokes `./node_modules/.bin/tsc` with `--ignoreConfig --strict --noEmit` and the Bun type definitions so you can check arbitrary scratch files directly. By contrast, `bun run typecheck` uses the root `tsconfig.json`, whose `include` covers only `src/leetcode/**/*.ts`.

The [TypeScript compiler options reference](https://www.typescriptlang.org/docs/handbook/compiler-options.html) documents `strict`, `noEmit`, and the module settings. Bun's [TypeScript guide](https://bun.sh/docs/typescript) explains the Bun type definitions and recommended compiler configuration.

## What the program already teaches

- `readonly number[]` documents that the function reads the array without mutating it.
- `Math.max(...scores)` spreads array elements as arguments; for empty arrays `Math.max()` returns `-Infinity`, so guarding `scores.length === 0` first is essential.
- `throw new Error(...)` rejects invalid inputs instead of returning misleading results.
- `export` and `import` let the test call the same function as the program.
- `import.meta.main` is true only when Bun runs this file as the entry point, not when the test imports it.

## Troubleshooting

**`bun: command not found`** — Finish the official install, open a new terminal, and run `bun --version`. Bun's installer normally adds its binary directory to `PATH`.

**`./node_modules/.bin/tsc: no such file or directory`** — You are either outside the repository root or have not run `bun install` there. Check that `package.json` is in the current directory.

**`Cannot find type definition file for 'bun'`** — Run `bun install` at the root. The package declares `@types/bun`; `typecheck:file` points at the root's `node_modules/@types` explicitly.

**`No inputs were found` after `bun run typecheck`** — That script uses the root `tsconfig.json`, whose include pattern is only the LeetCode source tree. Use `bun run typecheck:file <files...>` for scratch files.

**The program runs despite a type error** — That is expected runtime behavior. Bun's [runtime documentation](https://bun.sh/docs/runtime) says it transpiles TypeScript before execution; keep `bun run typecheck:file` as a separate check.

## Continue

Next, read [TypeScript Essentials](../typescript-essentials/) for the type and JavaScript runtime rules behind everyday code. Return to the [TypeScript learning track](../../learn/typescript/) at any time, or keep the [TypeScript DSA toolkit](../typescript-dsa-toolkit/) nearby once you begin problems.
