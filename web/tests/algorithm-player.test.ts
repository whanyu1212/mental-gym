import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { JSDOM } from "jsdom";

import {
	applyTeachingHighlights,
	clearTeachingHighlights,
} from "../src/lib/teaching/highlight.ts";
import {
	BASE_STEP_MS,
	clampStepIndex,
	formatSpeedLabel,
	getActionBadge,
	getDecisionSpec,
	getExplanationText,
	getFormulaSpec,
	getInvariantLines,
	getStepIntervalMs,
	nextPlaybackSpeed,
} from "../src/lib/teaching/playerModel.ts";
import {
	computePointerPositions,
	positionPointersOnTrack,
} from "../src/lib/teaching/pointerTrack.ts";

const source = (path: string) =>
	readFileSync(new URL(`../src/${path}`, import.meta.url), "utf8");

test("clampStepIndex clamps within valid step bounds", () => {
	assert.equal(clampStepIndex(-3, 5), 0);
	assert.equal(clampStepIndex(2, 5), 2);
	assert.equal(clampStepIndex(99, 5), 4);
	assert.equal(clampStepIndex(3, 0), 0);
});

test("playback speed cycles cleanly and scales step interval", () => {
	assert.equal(nextPlaybackSpeed(0.5), 1);
	assert.equal(nextPlaybackSpeed(1), 1.5);
	assert.equal(nextPlaybackSpeed(1.5), 2);
	assert.equal(nextPlaybackSpeed(2), 0.5);
	assert.equal(nextPlaybackSpeed(99), 1);

	assert.equal(getStepIntervalMs(1), BASE_STEP_MS);
	assert.equal(getStepIntervalMs(2), BASE_STEP_MS / 2);
	assert.equal(getStepIntervalMs(0), BASE_STEP_MS);
	assert.equal(formatSpeedLabel(1.5), "1.5×");
});

test("player model resolves explanation, action badge, invariant, and decision", () => {
	assert.equal(getExplanationText({ exp: "fallback", explanation: "primary" }), "primary");
	assert.equal(getExplanationText({ exp: "only exp" }), "only exp");
	assert.equal(getExplanationText(undefined), "");

	assert.deepEqual(getActionBadge({ exp: "", action: "swap" }), {
		action: "swap",
		label: "Swap",
	});
	assert.equal(getActionBadge({ exp: "" }), null);

	assert.deepEqual(getInvariantLines({ exp: "", invariant: "one rule" }), ["one rule"]);
	assert.deepEqual(getInvariantLines({ exp: "", invariant: ["first", " ", "second"] }), [
		"first",
		"second",
	]);
	assert.deepEqual(getInvariantLines({ exp: "" }), []);

	assert.deepEqual(
		getDecisionSpec({
			exp: "",
			reason: "fallback reason",
			callout: { title: "Edge case", body: "explicit body", tone: "warning" },
		}),
		{ title: "Edge case", body: "explicit body", tone: "warning" },
	);
	assert.deepEqual(getDecisionSpec({ exp: "", reason: "why this works" }), {
		title: "Why",
		body: "why this works",
		tone: "info",
	});
	assert.equal(getDecisionSpec({ exp: "" }), null);
});

test("getFormulaSpec supports string, latex, and styled token arrays", () => {
	assert.deepEqual(getFormulaSpec({ exp: "", formula: "a + b = c" }), {
		kind: "text",
		text: "a + b = c",
	});
	assert.deepEqual(getFormulaSpec({ exp: "", formula: { latex: "P[r][c]" } }), {
		kind: "text",
		text: "P[r][c]",
	});
	assert.deepEqual(
		getFormulaSpec({
			exp: "",
			formula: {
				tokens: [
					{ id: "lhs", text: "sum", tone: "info" },
					{ id: "op", text: "=" },
					{ id: "rhs", text: "9", tone: "success" },
				],
				emphasis: ["rhs"],
			},
		}),
		{
			kind: "tokens",
			tokens: [
				{ id: "lhs", text: "sum", tone: "info", emphasized: false },
				{ id: "op", text: "=", tone: "accent", emphasized: false },
				{ id: "rhs", text: "9", tone: "success", emphasized: true },
			],
		},
	);
	assert.equal(getFormulaSpec({ exp: "", formula: "   " }), null);
});

test("computePointerPositions centers single pointers and spreads co-located badges", () => {
	const anchors = [{ centerX: 20 }, { centerX: 70 }, { centerX: 120 }];
	const placements = computePointerPositions(
		anchors,
		[
			{ name: "left", index: 1, width: 24 },
			{ name: "right", index: 1, width: 24 },
			{ name: "mid", index: 0, width: 20 },
			{ name: "off", index: -1, width: 20 },
		],
		4,
	);

	// Co-located pair at centerX=70 has total width 24+4+24=52 -> starts at 44 and 72.
	assert.deepEqual(placements, [
		{ name: "left", visible: true, x: 44 },
		{ name: "right", visible: true, x: 72 },
		{ name: "mid", visible: true, x: 10 },
		{ name: "off", visible: false, x: 0 },
	]);

	// Co-located pair at index 0 clamps left edge to 0 so badges never clip.
	const edgePlacements = computePointerPositions(
		[{ centerX: 20 }],
		[
			{ name: "r", index: 0, width: 32 },
			{ name: "w", index: 0, width: 32 },
		],
		4,
	);
	assert.deepEqual(edgePlacements, [
		{ name: "r", visible: true, x: 0 },
		{ name: "w", visible: true, x: 36 },
	]);
});

test("positionPointersOnTrack writes translate3d transforms and hides off-board pointers", () => {
	const dom = new JSDOM(`
		<div id="track">
			<span id="c0">0</span>
			<span id="c1">1</span>
			<span id="p-left">L</span>
			<span id="p-right">R</span>
			<span id="p-off">X</span>
		</div>
	`);
	const doc = dom.window.document;
	const track = doc.getElementById("track")!;
	const c0 = doc.getElementById("c0")!;
	const c1 = doc.getElementById("c1")!;
	const pLeft = doc.getElementById("p-left")!;
	const pRight = doc.getElementById("p-right")!;
	const pOff = doc.getElementById("p-off")!;

	const rect = (left: number, width: number) =>
		({ left, width, right: left + width, top: 0, bottom: 32, height: 32, x: left, y: 0, toJSON() {} }) as DOMRect;

	track.getBoundingClientRect = () => rect(10, 200);
	c0.getBoundingClientRect = () => rect(10, 40); // center relative to track: 20
	c1.getBoundingClientRect = () => rect(70, 40); // center relative to track: 80
	Object.defineProperty(pLeft, "offsetWidth", { value: 24 });
	Object.defineProperty(pRight, "offsetWidth", { value: 24 });
	Object.defineProperty(pOff, "offsetWidth", { value: 24 });

	positionPointersOnTrack([c0, c1], track, [
		{ name: "left", element: pLeft, index: 0 },
		{ name: "right", element: pRight, index: 1 },
		{ name: "off", element: pOff, index: -1 },
	]);

	assert.equal(pLeft.dataset.active, "true");
	assert.equal(pLeft.getAttribute("aria-hidden"), "false");
	assert.equal(pLeft.style.transform, "translate3d(8px, 0, 0)");

	assert.equal(pRight.dataset.active, "true");
	assert.equal(pRight.style.transform, "translate3d(68px, 0, 0)");

	assert.equal(pOff.dataset.active, "false");
	assert.equal(pOff.getAttribute("aria-hidden"), "true");
});

test("teaching highlights apply classes and labels and clear them cleanly", () => {
	const dom = new JSDOM(`
		<div id="root">
			<span data-teach-target="cell:0">A</span>
			<span data-teach-target="cell:1">B</span>
		</div>
	`);
	const root = dom.window.document.getElementById("root")!;
	const c0 = root.querySelector('[data-teach-target="cell:0"]')!;
	const c1 = root.querySelector('[data-teach-target="cell:1"]')!;

	applyTeachingHighlights(root, [
		{ target: "cell:0", kind: "write", label: "Write here" },
		{ target: "cell:1", kind: "region-subtract", label: "Overlap" },
	]);

	assert.ok(c0.classList.contains("teach-write"));
	assert.equal(c0.getAttribute("data-teach-label"), "Write here");
	assert.ok(c1.classList.contains("teach-region-subtract"));
	assert.equal(c1.getAttribute("data-teach-label"), "Overlap");

	clearTeachingHighlights(root);
	assert.equal(c0.classList.contains("teach-write"), false);
	assert.equal(c0.hasAttribute("data-teach-label"), false);
	assert.equal(c1.classList.contains("teach-region-subtract"), false);
});

test("AlgorithmPlayer keeps visuals first, applies highlights after step-change, and styles host card", () => {
	const player = source("components/framework/AlgorithmPlayer.astro");

	// Host card selector must match <algo-player class="animation"> (no descendant space).
	assert.match(player, /algo-player\.animation\s*\{/);
	assert.doesNotMatch(player, /algo-player\s+\.animation\s*\{/);

	// Visuals-first layout: stage -> transport -> teaching-content.
	const stageIdx = player.indexOf('class="anim-stage"');
	const transportIdx = player.indexOf('class="anim-transport"');
	const teachingIdx = player.indexOf('class="teaching-content"');
	assert.ok(stageIdx > 0 && stageIdx < transportIdx && transportIdx < teachingIdx);

	// Highlights must be applied AFTER dispatching step-change so child renderers
	// rebuilding DOM/classes do not wipe teaching highlights.
	const dispatchIdx = player.indexOf('new CustomEvent("step-change"');
	const applyIdx = player.indexOf("applyTeachingHighlights(this, step.highlights)");
	assert.ok(dispatchIdx > 0 && applyIdx > dispatchIdx);

	// Native range scrubber, accessible legend list, modifier guard, and Play/Pause without aria-pressed.
	assert.match(player, /type="range"[\s\S]*class="anim-scrubber player-scrubber"/);
	assert.match(player, /class="highlight-legend player-highlight-legend is-hidden" role="list"/);
	assert.match(player, /if \(e\.metaKey \|\| e\.ctrlKey \|\| e\.altKey\) return;/);
	assert.doesNotMatch(player, /player-play[^>]*aria-pressed/);

	// Initial Step 0 dispatch waits for any unupgraded ancestor <*-visuals>/<*-viz> custom element.
	assert.match(player, /customElements\.whenDefined\(/);
	assert.match(player, /Promise\.all\(pendingHosts\.map/);

	// Active pointer selector must outrank any host-scoped base rule under Astro CSS scoping.
	const pointerPlayer = source("components/framework/PointerArrayPlayer.astro");
	assert.match(pointerPlayer, /pointer-array-visuals \.pa-glide-ptr\[data-active="true"\]\s*\{\s*opacity:\s*1;/);
	assert.doesNotMatch(pointerPlayer, /pointer-array-visuals \.pa-glide-ptr\s*\{[^}]*opacity:\s*0/);
});
