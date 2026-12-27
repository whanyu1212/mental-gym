import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import test from "node:test";

import { problems } from "../src/data/problems.ts";

import {
	computeVisibility,
	GLOBAL_PREFS_KEY,
	loadNoteStudyState,
	NOTE_PROGRESS_PREFIX,
	revealTarget,
	saveNoteStudyState,
	selectActiveSprint,
	setStudyTab,
	stepFocusSprint,
	toggleFocusMode,
	toggleSprintCompleted,
	type SectionMeta,
	type SprintMeta,
	type StorageLike,
} from "../src/scripts/note-study-mode.ts";

const SECTIONS: SectionMeta[] = [
	{ tab: "core", label: "Core 150", badge: "2 sprints" },
	{ tab: "extensions", label: "Extensions 250", badge: "1 sprint" },
	{ tab: "reference", label: "Cheat Sheet", badge: "Ref" },
];

const SPRINTS: SprintMeta[] = [
	{ id: "s1", tab: "core", title: "Sprint 1", num: "1 / 2", time: "3m" },
	{ id: "s2", tab: "core", title: "Sprint 2", num: "2 / 2", time: "4m" },
	{ id: "e1", tab: "extensions", title: "Ext 1", num: "1 / 1", time: "3m" },
];

function memoryStorage(initial: Record<string, string> = {}): StorageLike {
	const map = new Map<string, string>(Object.entries(initial));
	return {
		getItem: (key) => map.get(key) ?? null,
		setItem: (key, value) => {
			map.set(key, value);
		},
	};
}

test("defaults to core tab and ignores corrupt storage", () => {
	const storage = memoryStorage({
		[GLOBAL_PREFS_KEY]: "{not-json",
		[`${NOTE_PROGRESS_PREFIX}sliding_window`]: JSON.stringify(["s1", "ghost"]),
	});

	const state = loadNoteStudyState("sliding_window", SECTIONS, SPRINTS, storage);
	assert.equal(state.tab, "core");
	assert.equal(state.focus, false);
	assert.equal(state.activeSprintId, "s1");
	assert.deepEqual(state.completed, ["s1"]);
});

test("persists global reading mode and per-note completion", () => {
	const storage = memoryStorage();
	let state = loadNoteStudyState("two_pointers", SECTIONS, SPRINTS, storage);
	state = setStudyTab(state, "all", SPRINTS);
	state = toggleSprintCompleted(state, "s2");
	saveNoteStudyState("two_pointers", state, storage);

	const sameNote = loadNoteStudyState("two_pointers", SECTIONS, SPRINTS, storage);
	assert.equal(sameNote.tab, "all");
	assert.deepEqual(sameNote.completed, ["s2"]);

	const otherNote = loadNoteStudyState("sliding_window", SECTIONS, SPRINTS, storage);
	assert.equal(otherNote.tab, "all");
	assert.deepEqual(otherNote.completed, []);
});

test("focus mode hides checkpoints and scopes to one sprint", () => {
	let state = loadNoteStudyState("sliding_window", SECTIONS, SPRINTS);
	state = toggleSprintCompleted(state, "s1");
	state = toggleFocusMode(state, SPRINTS);

	assert.equal(state.focus, true);
	assert.equal(state.activeSprintId, "s1");

	const plan = computeVisibility(state, SECTIONS, SPRINTS);
	assert.equal(plan.showCheckpoints, false);
	assert.deepEqual([...plan.visibleTabs], ["core"]);
	assert.deepEqual([...plan.visibleSprintIds], ["s1"]);

	state = stepFocusSprint(state, 1, SPRINTS);
	assert.equal(state.activeSprintId, "s2");
	// Clamps at end
	state = stepFocusSprint(state, 1, SPRINTS);
	assert.equal(state.activeSprintId, "s2");
});

test("toggling focus on reference tab switches to core sprint", () => {
	let state = loadNoteStudyState("sliding_window", SECTIONS, SPRINTS);
	state = setStudyTab(state, "reference", SPRINTS);
	assert.equal(state.focus, false);

	state = toggleFocusMode(state, SPRINTS);
	assert.equal(state.focus, true);
	assert.equal(state.tab, "core");
	assert.equal(state.activeSprintId, "s1");
});

test("all mode shows every section and sprint", () => {
	let state = loadNoteStudyState("sliding_window", SECTIONS, SPRINTS);
	state = setStudyTab(state, "all", SPRINTS);

	const plan = computeVisibility(state, SECTIONS, SPRINTS);
	assert.equal(plan.showCheckpoints, true);
	assert.deepEqual([...plan.visibleTabs].sort(), ["core", "extensions", "reference"]);
	assert.deepEqual([...plan.visibleSprintIds].sort(), ["e1", "s1", "s2"]);
});

test("revealTarget switches tab and focus sprint for deep links", () => {
	let state = loadNoteStudyState("sliding_window", SECTIONS, SPRINTS);
	state = toggleFocusMode(state, SPRINTS);
	assert.equal(state.tab, "core");
	assert.equal(state.activeSprintId, "s1");

	const revealedExt = revealTarget(state, "extensions", "e1", SPRINTS);
	assert.equal(revealedExt.tab, "extensions");
	assert.equal(revealedExt.activeSprintId, "e1");

	const revealedRef = revealTarget(revealedExt, "reference", null, SPRINTS);
	assert.equal(revealedRef.tab, "reference");
	assert.equal(revealedRef.focus, false);

	const selected = selectActiveSprint(setStudyTab(state, "all", SPRINTS), "e1", SPRINTS);
	assert.equal(selected.tab, "all");
	assert.equal(selected.activeSprintId, "e1");

	// Non-sprint target (e.g. a Part 2 heading) inside `all` + `focus` must exit focus.
	const allFocus = setStudyTab(state, "all", SPRINTS);
	assert.equal(allFocus.tab, "all");
	assert.equal(allFocus.focus, true);
	const revealedHeading = revealTarget(allFocus, "extensions", null, SPRINTS);
	assert.equal(revealedHeading.focus, false);
});

test("asymptotic analysis note exposes launchpad, three study tabs, and sprint cards", () => {
	const raw = readFileSync(
		new URL("../../notes/foundations/asymptotic-analysis.mdx", import.meta.url),
		"utf8",
	);
	assert.match(raw, /<NoteLaunchpad/);
	assert.match(raw, /<StudySection\s+tab="core"/);
	assert.match(raw, /<StudySection\s+tab="extensions"/);
	assert.match(raw, /<StudySection\s+tab="reference"/);
	assert.match(raw, /<PatternSprint/);
});

test("polished pattern notes expose launchpad, all three study tabs, and follow-ups", () => {
	const notesRoot = new URL("../../notes/patterns/", import.meta.url);
	for (const file of ["arrays_and_hashing.mdx", "two_pointers.mdx", "sliding_window.mdx", "stack.mdx", "binary_search.mdx", "linked_list.mdx", "trees.mdx"]) {
		const raw = readFileSync(new URL(file, notesRoot), "utf8");
		assert.match(raw, /<NoteLaunchpad/, `${file} missing NoteLaunchpad`);
		assert.match(raw, /<StudySection\s+tab="core"/, `${file} missing core StudySection`);
		assert.match(raw, /<StudySection\s+tab="extensions"/, `${file} missing extensions StudySection`);
		assert.match(raw, /<StudySection\s+tab="reference"/, `${file} missing reference StudySection`);
		assert.match(raw, /Interview follow-ups/, `${file} missing interview follow-ups`);
		assert.match(raw, /## Final Recall/, `${file} missing Final Recall`);
	}
});

test("all study .mdx notes use Option 1 study-mode components with matching sprint counts", () => {
	const notesRoot = new URL("../../notes/", import.meta.url);
	const files: string[] = [];

	function walk(dir: URL, prefix = "") {
		for (const entry of readdirSync(dir, { withFileTypes: true })) {
			const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
			if (entry.isDirectory()) {
				if (rel === "templates" || rel === "roadmap/examples") continue;
				walk(new URL(`${entry.name}/`, dir), rel);
			} else if (entry.name.endsWith(".mdx")) {
				files.push(rel);
			}
		}
	}

	walk(notesRoot);
	assert.ok(files.length >= 39, `expected at least 39 .mdx study notes, found ${files.length}`);

	for (const rel of files) {
		const raw = readFileSync(new URL(rel, notesRoot), "utf8");
		assert.match(raw, /<NoteLaunchpad/, `${rel}: missing NoteLaunchpad`);
		assert.match(raw, /<StudySection\s+tab="core"/, `${rel}: missing core StudySection`);
		assert.match(raw, /<StudySection\s+tab="reference"/, `${rel}: missing reference StudySection`);

		const coreCountProp = raw.match(/\bcoreCount=\{(\d+)\}/);
		const extCountProp = raw.match(/\bextCount=\{(\d+)\}/);
		const actualCore = raw.match(/<PatternSprint\b[^>]*tab="core"/g)?.length ?? 0;
		const actualExt = raw.match(/<PatternSprint\b[^>]*tab="extensions"/g)?.length ?? 0;

		assert.ok(coreCountProp, `${rel}: missing coreCount prop`);
		assert.equal(Number(coreCountProp[1]), actualCore, `${rel}: coreCount mismatch`);
		assert.equal(extCountProp ? Number(extCountProp[1]) : 0, actualExt, `${rel}: extCount mismatch`);
		assert.equal(raw.match(/<PatternSprint\b[^>]*tab="reference"/g), null, `${rel}: PatternSprint cannot use tab="reference"`);
	}
});

test("all pattern notes use ProblemBrief with valid NeetCode, LeetCode, and local links", () => {
	const patternsRoot = new URL("../../notes/patterns/", import.meta.url);
	const patternFiles = readdirSync(patternsRoot)
		.filter((name) => name.endsWith(".mdx"))
		.sort();
	const knownSlugs = new Set(problems.map((p) => p.slug));

	assert.ok(patternFiles.length >= 8, `expected at least 8 pattern notes, found ${patternFiles.length}`);

	let totalBriefs = 0;
	for (const file of patternFiles) {
		const raw = readFileSync(new URL(file, patternsRoot), "utf8");
		assert.match(raw, /import ProblemBrief from/, `${file}: missing ProblemBrief import`);

		const blocks = [...raw.matchAll(/<ProblemBrief\b([\s\S]*?)>([\s\S]*?)<\/ProblemBrief>/g)];
		assert.ok(blocks.length > 0, `${file}: expected at least one ProblemBrief block`);
		totalBriefs += blocks.length;

		for (const [, attrs, body] of blocks) {
			const id = attrs.match(/\bid="([^"]+)"/)?.[1];
			const title = attrs.match(/\btitle="([^"]+)"/)?.[1];
			const neetcode = attrs.match(/\bneetcode="([^"]+)"/)?.[1];
			const leetcode = attrs.match(/\bleetcode="([^"]+)"/)?.[1];
			const localHref = attrs.match(/\blocalHref="([^"]+)"/)?.[1];

			assert.ok(id, `${file}: ProblemBrief missing id`);
			assert.ok(title, `${file} (${id}): ProblemBrief missing title`);
			assert.match(
				neetcode ?? "",
				/^https:\/\/neetcode\.io\/problems\/[a-z0-9-]+\/question$/,
				`${file} (${id}): invalid neetcode URL`,
			);
			assert.match(
				leetcode ?? "",
				/^https:\/\/leetcode\.com\/problems\/[a-z0-9-]+\/$/,
				`${file} (${id}): invalid leetcode URL`,
			);
			if (localHref) {
				const slug = localHref.replace(/^\.\.\/\.\.\/algorithms\//, "").replace(/\/$/, "");
				assert.ok(knownSlugs.has(slug), `${file} (${id}): unknown localHref slug "${slug}"`);
			}
			assert.ok(body.trim().length > 20, `${file} (${id}): ProblemBrief body is empty`);
		}
	}

	assert.ok(totalBriefs >= 90, `expected at least 90 ProblemBrief blocks across pattern notes, found ${totalBriefs}`);
});

test("shared animation registry stays synced with problems.ts and pattern notes avoid duplicate imports", () => {
	const registryRaw = readFileSync(
		new URL("../src/components/animations.ts", import.meta.url),
		"utf8",
	);
	const problemPageRaw = readFileSync(
		new URL("../src/pages/algorithms/[slug].astro", import.meta.url),
		"utf8",
	);
	const briefRaw = readFileSync(
		new URL("../src/components/notes/ProblemBrief.astro", import.meta.url),
		"utf8",
	);

	assert.match(problemPageRaw, /getAnimationForSlug/, "[slug].astro should read from shared animation registry");
	assert.match(briefRaw, /getAnimationForSlug/, "ProblemBrief.astro should read from shared animation registry");

	const mapMatch = registryRaw.match(/export const animationBySlug = \{([\s\S]*?)\} as const;/);
	assert.ok(mapMatch, "animations.ts missing animationBySlug map");

	const knownSlugs = new Set(problems.map((p) => p.slug));
	const registeredSlugs = [...mapMatch[1].matchAll(/"([^"]+)":\s*(\w+)/g)];
	assert.ok(registeredSlugs.length >= 40, `expected at least 40 registered animations, found ${registeredSlugs.length}`);

	for (const [, slug] of registeredSlugs) {
		assert.ok(knownSlugs.has(slug), `animations.ts registers unknown problem slug "${slug}"`);
	}

	const registeredFiles = new Set(
		[...registryRaw.matchAll(/import\s+\w+\s+from\s+"(\.[^"]+\.astro)";/g)].map(
			([, relPath]) => relPath.split("/").pop()!,
		),
	);
	const patternsRoot = new URL("../../notes/patterns/", import.meta.url);
	for (const file of readdirSync(patternsRoot).filter((name) => name.endsWith(".mdx"))) {
		const raw = readFileSync(new URL(file, patternsRoot), "utf8");
		for (const [, importPath] of raw.matchAll(/import\s+\w+\s+from\s+["']([^"']+\.astro)["'];/g)) {
			const basename = importPath.split("/").pop()!;
			assert.ok(
				!registeredFiles.has(basename),
				`${file} duplicates registered animation ${basename} (ProblemBrief renders it automatically)`,
			);
		}
	}
});
