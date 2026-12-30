---
title: Notes Organization
category: Meta
---

# Notes

This directory contains reusable technical knowledge that complements the practice artifacts in `src/`.

Public notes on the site are authored teaching content. Browser attempts, highlights, and weekly hours stay in IndexedDB and are never published by adding a Markdown file here.

## Scope

Notes should help answer one or more of these questions:

- What is the core idea behind a concept, pattern, or technique?
- What invariant, trade-off, or complexity result matters?
- When should a technique be used, and when should it not?
- Which implementations or exercises demonstrate it?

Link related solutions and implementations when they provide useful practice context.

## Organization

Notes are filed by topic:

```text
notes/
├── foundations/            # complexity analysis and interview questions
├── patterns/               # DSA patterns: arrays & hashing, two pointers, sliding window, …
├── languages/              # setup and essentials for Python, Julia, TypeScript, Rust
├── toolkits/               # language references (Python, Julia, TypeScript, Rust)
├── llm/                    # Transformer internals, scaling, and decoding
├── rl/                     # deep RL, policy gradients, PPO, and post-training
├── agents/                 # agent harnesses, context engineering, evals, and security
├── ml/                     # core ML foundations and from-scratch implementations
├── system-design/          # architecture case studies
├── recommendation-system/  # experimentation and metrics collection
├── roadmap/examples/       # labeled course-note examples linked to a module
└── templates/              # copy-paste outlines; kind: template
```

A note's URL is `/notes/<id>/`. The id comes from `noteId` in `web/src/lib/note-id.ts`, which `web/src/content.config.ts` passes to the loader as `generateId`. By default the id is the note's path under `notes/` without the extension (for example `recommendation-system/metrics`). Notes in `foundations/`, `patterns/`, `toolkits/`, `ml/` and `system-design/` were filed there after they were published, so each pins its original id with a frontmatter `slug:` (for example `slug: two_pointers`). That id is part of public URLs, cross-links in `web/src/data/`, and the key for saved highlights in IndexedDB. Keep an existing note's `slug:` when you move or rename the file.

New notes in those folders can omit `slug:` and use the folder path as their id, or set `slug:` to a short root-level id. Either way, `web/tests/notes.test.ts` fails if two notes publish the same id.

## Learning tracks

The Learn hub at `/learn/` groups Python, Julia, TypeScript, and Rust into ordered tracks. `web/src/data/learningTracks.ts` links to published note IDs and existing practice pages; it does not change where notes live or their URLs. Each track starts with a setup lesson and an essentials lesson in `notes/languages/`. Missing references and practice resources are labeled as coming next until content is available.

The full library stays at `/notes/`. Add a lowercase `python`, `julia`, `typescript`, or `rust` tag to language-specific notes so they appear in the language filter. Shared algorithm foundations remain accessible from every track through the Learn hub.

## File Naming

Use lowercase, hyphen-separated filenames that describe the topic:

```text
binary-search-invariants.mdx
logistic-regression-gradient-descent.mdx
cache-aside-pattern.mdx
```

Use `.md` for straightforward prose. Use `.mdx` **only** when the note imports an Astro component (for example `arrays_and_hashing.mdx`). Keep prose-only notes as `.md` so they stay on the lighter Markdown pipeline. Frontmatter fields are the same for both.

## Categories

Use one of these categories for new notes:

- `Agents` for tool harnesses, context engineering, agent evaluation, and security.
- `Reinforcement Learning` for MDPs, policy gradients, PPO, RLHF/DPO, and RLVR/verifiers.
- `LLMs` for tokenization, Transformer internals, scaling laws, and decoding.
- `Machine Learning` for classical ML foundations, implementations, and evaluation.
- `System Design` for architecture, scaling, reliability, and trade-offs.
- `DSA` (or `Complexity` / `Patterns` / `Languages`) for algorithms and language references.
- `Templates` for copy-paste outlines (`kind: template` only).

## Frontmatter

New published notes should include frontmatter like this:

```yaml
---
title: Binary Search Invariants
description: The decision rule and boundary handling behind binary search.
category: DSA
order: 10
status: wip
kind: concept
tags:
  - dsa
  - binary-search
---
```

Optional fields, all backward-compatible:

| Field | Meaning |
| --- | --- |
| `slug` | Published id and URL segment. Omit to use the path under `notes/`; see [Organization](#organization). |
| `kind` | `concept` (default if omitted), `course`, `weekly-review`, or `template`. |
| `courseId` | Must match `courses[].id` in `web/src/data/roadmap.ts`. |
| `moduleId` | Must match a `RoadmapModule.id`. Notes declaring `moduleId` automatically appear on that module's card on `/roadmap/[track]/` and roll up into `/roadmap/` pillar counts. |
| `relatedExercises` | `{ domain, slug }` pairs using the same domains as the roadmap (`algorithm`, `ml`, `sql`, `note`, `system-design`). |
| `sourceUrl` | Canonical course or paper URL. |

Use `status: wip` while developing a note and `status: stable` once it is ready to rely on as a reference. Keep tags specific enough to support future navigation and discovery. `order` is optional; use it when notes in the same category need a deliberate reading sequence.

`kind: template` notes are listed separately on `/notes` so they are not mixed in with teaching copy. `kind: weekly-review` is for the outline only; filled personal reviews do not belong in this directory.

## Course notes and weekly reviews

Copy `templates/course-note.md` for a public explanation tied to a roadmap week. Set `kind: course` plus `courseId` and `moduleId`. A labeled example lives at `roadmap/examples/foundation-01-course-note.md`.

Copy `templates/weekly-review.md` locally for planned versus actual hours, work attempted, evidence links, a failure or misconception, what you can now explain, and next week's adjustment. `templates/weekly-review-example.md` shows the fields filled with placeholders. Do not commit actual hours or private attempts.

## Note Outline

Copy and adapt this outline for a new concept note:

```md
# Topic Title

## Intuition

Explain the problem this concept solves and the mental model to retain.

## Baseline and Improvement

Describe the simple approach first, where its cost comes from, and the key observation that enables a better approach.

## Invariant or Correctness

State the condition that remains true throughout the algorithm or process. Explain why it establishes correctness.

## Complexity

State and justify time and space complexity.

## Implementation Notes

Document important API contracts, data shapes, state transitions, or language-specific details.

## Edge Cases and Pitfalls

List the failures that are easy to miss and how to test for them.

## Related Practice

- Problem: link to the relevant practice prompt.
- Implementation: link to the source file or repository implementation.
- Related note: link to a prerequisite or follow-up concept.
```
