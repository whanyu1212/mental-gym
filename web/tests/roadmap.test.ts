import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { mlProblems } from "../src/data/mlProblems.ts";
import { problems } from "../src/data/problems.ts";
import {
	coreAndCapstoneForTrack,
	courses,
	exerciseHref,
	moduleHref,
	modules,
	modulesForTrack,
	noteCourseId,
	pillars,
	tracks,
	validateRoadmap,
	type ReferenceCatalog,
} from "../src/data/roadmap.ts";
import {
	noteCountByPillar,
	noteCountForTrack,
	notesForModule,
	pillarCoverageMatrix,
	type RoadmapLinkedNote,
} from "../src/lib/roadmap-notes.ts";
import { noteFiles } from "./note-files.ts";

const projectRoot = new URL("../..", import.meta.url);

function slugsFromSource(relativePath: string): Set<string> {
	const source = readFileSync(new URL(relativePath, projectRoot), "utf8");
	return new Set([...source.matchAll(/\bslug:\s*"([^"]+)"/g)].map((match) => match[1]));
}

const catalog: ReferenceCatalog = {
	algorithm: new Set(problems.map((problem) => problem.slug)),
	ml: new Set(mlProblems.map((problem) => problem.slug)),
	sql: slugsFromSource("web/src/data/sqlProblems.ts"),
	note: new Set(noteFiles(new URL("notes/", projectRoot)).map((note) => note.id)),
	"system-design": new Set(["sd-real-time-ml-inference"]),
};

test("complete roadmap validates against existing content", () => {
	assert.deepEqual(validateRoadmap(catalog), []);
});

test("role lenses share foundations and include every prerequisite in order", () => {
	assert.deepEqual(
		tracks.map((track) => track.id),
		["all-rounder", "applied-ai", "model-post-training", "ml-infrastructure"],
	);

	const sharedFoundations = tracks[0].foundationIds;
	assert.equal(sharedFoundations.length, 8);
	assert.equal(new Set(sharedFoundations).size, 8);

	for (const track of tracks) {
		assert.deepEqual(track.foundationIds, sharedFoundations);
		assert.ok(track.coreIds.length >= 6, `${track.id} should have core modules`);
		assert.ok(track.capstoneIds.length >= 2, `${track.id} should have capstone modules`);
		assert.ok(track.targetRoles.length > 0, `${track.id} should list target roles`);

		const scheduled = modulesForTrack(track);
		const posById = new Map(scheduled.map((module, index) => [module.id, index]));
		for (const module of scheduled) {
			for (const prerequisiteId of module.prerequisiteIds) {
				const prereqPos = posById.get(prerequisiteId);
				assert.ok(
					prereqPos !== undefined && prereqPos < (posById.get(module.id) ?? -1),
					`${track.id}: ${module.id} prerequisite ${prerequisiteId} must appear earlier in the lens`,
				);
			}
		}

		const mlDrills = new Set(
			coreAndCapstoneForTrack(track)
				.flatMap((module) => module.exercises)
				.filter((exercise) => exercise.domain === "ml")
				.map((exercise) => exercise.slug),
		);
		assert.ok(mlDrills.size >= 15, `${track.id} only curates ${mlDrills.size} core ML drills`);
	}
});

test("learning sources preserve original Stanford IDs and include frontier references", () => {
	const ids = new Set(courses.map((source) => source.id));
	for (const id of [
		"stanford-cs229-2022",
		"stanford-cs230-2018",
		"stanford-cs224n-2024",
		"stanford-cs145-2024",
		"stanford-cs276-2019",
		"stanford-cs229s-2024",
		"stanford-cs336-2024",
		"stanford-cs224v-2025",
		"stanford-cs329s-2022",
		"stanford-cme295-2026",
		"stanford-cs329a-2026",
		"stanford-cs329t-2026",
		"stanford-cs224r-2025",
		"stanford-cs312-2026",
		"openai-spinningup",
		"cleanrl",
		"rlhf-book",
		"anthropic-agents",
		"applied-llms",
		"jax-scaling-book",
	]) {
		assert.ok(ids.has(id), `missing source ${id}`);
	}

	for (const source of courses) {
		assert.match(source.url, /^https:\/\//, `${source.id} has no secure URL`);
		assert.ok(source.offering.trim(), `${source.id} is missing offering/edition`);
		assert.ok(source.accessNotes.trim(), `${source.id} is missing access notes`);
		assert.ok(source.computeNotes.trim(), `${source.id} is missing compute notes`);
	}
});

test("two-way note helpers filter templates, sort consistently, and roll up pillar and track counts", () => {
	const sampleNotes: RoadmapLinkedNote[] = [
		{ id: "rl/ppo-unranked", title: "Alpha note", moduleId: "rl-policy-gradients-and-ppo" },
		{ id: "rl/ppo-wip-b", title: "Beta WIP", status: "wip", order: 2, moduleId: "rl-policy-gradients-and-ppo" },
		{ id: "rl/ppo-wip-a", title: "Alpha WIP", status: "wip", order: 1, moduleId: "rl-policy-gradients-and-ppo" },
		{ id: "rl/ppo-stable", title: "Policy gradients", status: "stable", moduleId: "rl-policy-gradients-and-ppo" },
		{ id: "templates/course-note", title: "Template", kind: "template", moduleId: "rl-policy-gradients-and-ppo" },
		{ id: "meta/readme", title: "Meta", category: "Meta", moduleId: "rl-policy-gradients-and-ppo" },
		{ id: "agents/harnesses", title: "Agent harnesses", status: "stable", moduleId: "applied-agent-harnesses" },
		{ id: "capstone/defense", title: "Defense memo", status: "stable", moduleId: "capstone-interview-defense" },
		{ id: "foundations/week1", title: "Complexity", status: "stable", moduleId: "foundation-01-python-and-complexity" },
	];

	const ppoNotes = notesForModule(sampleNotes, "rl-policy-gradients-and-ppo");
	assert.deepEqual(
		ppoNotes.map((note) => note.id),
		["rl/ppo-stable", "rl/ppo-wip-a", "rl/ppo-wip-b", "rl/ppo-unranked"],
	);

	const byPillar = noteCountByPillar(sampleNotes, modules);
	assert.equal(byPillar["rl-post-training"], 4);
	assert.equal(byPillar["applied-ai-agents"], 1);
	assert.equal(byPillar["llm-internals"], 0);
	// Cross-pillar capstone notes do not inflate the Foundations pillar count.
	assert.equal(byPillar.foundations, 1);

	const allRounder = tracks.find((track) => track.id === "all-rounder")!;
	// Default track count covers core + capstone (4 RL + 1 agent + 1 cross-pillar capstone = 6).
	assert.equal(noteCountForTrack(sampleNotes, allRounder), 6);
	assert.equal(noteCountForTrack(sampleNotes, allRounder, { includeFoundations: true }), 7);

	const matrix = pillarCoverageMatrix(tracks, pillars, modules, sampleNotes);
	assert.equal(matrix.length, pillars.length);

	const rlRow = matrix.find((row) => row.pillar.id === "rl-post-training")!;
	assert.equal(rlRow.noteCount, 4);
	assert.equal(rlRow.cells.find((cell) => cell.trackId === "model-post-training")!.level, "deep");
	assert.equal(rlRow.cells.find((cell) => cell.trackId === "ml-infrastructure")!.level, "light");
	assert.equal(rlRow.cells.find((cell) => cell.trackId === "ml-infrastructure")!.firstModuleId, undefined);

	const llmRow = matrix.find((row) => row.pillar.id === "llm-internals")!;
	assert.equal(llmRow.cells.find((cell) => cell.trackId === "all-rounder")!.level, "core");

	const foundationsRow = matrix.find((row) => row.pillar.id === "foundations")!;
	assert.equal(foundationsRow.noteCount, 1);
	assert.equal(foundationsRow.cells[0].level, "foundation");
	assert.equal(foundationsRow.cells[0].moduleCount, 8);
});

test("route and course lookup helpers return stable anchors", () => {
	assert.equal(
		exerciseHref({ domain: "algorithm", slug: "1-two-sum" }),
		"/algorithms/1-two-sum/",
	);
	assert.equal(
		exerciseHref({ domain: "ml", slug: "scaled-dot-product-attention" }),
		"/machine-learning/scaled-dot-product-attention/",
	);
	assert.equal(
		exerciseHref({ domain: "sql", slug: "customers-without-orders" }),
		"/sql/customers-without-orders/",
	);
	assert.equal(
		exerciseHref({ domain: "note", slug: "asymptotic-analysis" }),
		"/notes/asymptotic-analysis/",
	);
	assert.equal(
		moduleHref("foundation-01-python-and-complexity"),
		"/roadmap/all-rounder/#foundation-01-python-and-complexity",
	);
	assert.equal(
		moduleHref("rl-policy-gradients-and-ppo"),
		"/roadmap/all-rounder/#rl-policy-gradients-and-ppo",
	);
	assert.equal(moduleHref("missing-module"), undefined);
	assert.equal(
		noteCourseId({ moduleId: "foundation-01-python-and-complexity" }),
		"stanford-cs229-2022",
	);
	assert.equal(
		noteCourseId({ courseId: "stanford-cs145-2024", moduleId: "foundation-01-python-and-complexity" }),
		"stanford-cs145-2024",
	);
	assert.equal(noteCourseId({ moduleId: "missing-module" }), undefined);
});

test("roadmap pages wire pillar matrix, anchor offsets, and two-way module notes", () => {
	const overview = readFileSync(new URL("web/src/pages/roadmap/index.astro", projectRoot), "utf8");
	const matrix = readFileSync(new URL("web/src/components/roadmap/PillarMatrix.astro", projectRoot), "utf8");
	const trackPage = readFileSync(new URL("web/src/pages/roadmap/[track].astro", projectRoot), "utf8");

	assert.match(overview, /<PillarMatrix/);
	assert.match(matrix, /role="region"/);
	assert.match(matrix, /@container \(width < 680px\)/);
	assert.match(matrix, /content: attr\(data-label\)/);
	assert.match(trackPage, /<ModuleCard/);
	assert.match(trackPage, /notesForModule\(/);
	assert.match(trackPage, /scroll-margin-top:\s*130px/);
});
