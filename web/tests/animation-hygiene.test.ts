import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import test from "node:test";
import { noteAnimationById } from "../src/data/noteAnimations/index.ts";

const componentsDir = new URL("../src/components/", import.meta.url);
const tokensSource = readFileSync(new URL("../src/styles/tokens.css", import.meta.url), "utf8");
const layoutSource = readFileSync(new URL("../src/layouts/Layout.astro", import.meta.url), "utf8");

function collectDefinedTokens(): Set<string> {
	const tokens = new Set<string>();
	for (const src of [tokensSource, layoutSource]) {
		for (const match of src.matchAll(/(--[a-zA-Z0-9_-]+)\s*:/g)) {
			tokens.add(match[1]);
		}
	}
	return tokens;
}

/**
 * Covers all interactive animations across the site:
 * every problem `*Animation.astro` and every learning-material `notes/*Viz.astro`.
 */
function allAnimationFiles(): { name: string; source: string }[] {
	const rootFiles = readdirSync(componentsDir)
		.filter((name) => name.endsWith("Animation.astro"))
		.sort()
		.map((name) => ({
			name,
			source: readFileSync(new URL(name, componentsDir), "utf8"),
		}));

	const notesDir = new URL("notes/", componentsDir);
	const noteFiles = readdirSync(notesDir)
		.filter((name) => name.endsWith("Viz.astro"))
		.sort()
		.map((name) => ({
			name: `notes/${name}`,
			source: readFileSync(new URL(name, notesDir), "utf8"),
		}));

	const playersDir = new URL("notes/players/", componentsDir);
	const playerFiles = readdirSync(playersDir)
		.filter((name) => name.endsWith(".astro"))
		.sort()
		.map((name) => ({
			name: `notes/players/${name}`,
			source: readFileSync(new URL(name, playersDir), "utf8"),
		}));

	return [...rootFiles, ...noteFiles, ...playerFiles];
}

function extractStyleBlock(source: string): string {
	return Array.from(source.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g))
		.map((m) => m[1])
		.join("\n")
		.replace(/\/\*[\s\S]*?\*\//g, "");
}

function extractFrontmatter(source: string): string {
	const match = source.match(/^---\r?\n([\s\S]*?)\r?\n---/);
	return match ? match[1] : "";
}

test("all problem animations use defined CSS custom properties and no hardcoded colors in styles", () => {
	const definedTokens = collectDefinedTokens();
	const missingTokens: string[] = [];
	const hardcodedColors: string[] = [];

	for (const { name, source } of allAnimationFiles()) {
		const css = extractStyleBlock(source);
		const localDefined = new Set<string>();
		for (const m of css.matchAll(/(--[a-zA-Z0-9_-]+)\s*:/g)) {
			localDefined.add(m[1]);
		}
		for (const m of css.matchAll(/var\(\s*(--[a-zA-Z0-9_-]+)/g)) {
			const token = m[1];
			if (!definedTokens.has(token) && !localDefined.has(token)) {
				missingTokens.push(`${name}: ${token}`);
			}
		}
		// Allow tokenized `rgb(var(--accent-rgb) / 40%)` while flagging literal hex/rgb/hsl/oklch values.
		const colorMatches = css.match(
			/#[0-9a-fA-F]{3,8}\b|(?:rgba?|hsla?|oklch)\(\s*(?!var\()[^)]+\)/g,
		);
		if (colorMatches) {
			hardcodedColors.push(`${name}: ${colorMatches.join(", ")}`);
		}
	}

	assert.deepEqual(missingTokens, []);
	assert.deepEqual(hardcodedColors, []);
});

test("all problem animations use highlights schema, valid highlight kinds, and dynamic pointer targets", () => {
	const legacyTargets: string[] = [];
	const invalidDerive: string[] = [];
	const staticIndexZeroPointer: string[] = [];
	const danglingTargets: string[] = [];

	for (const { name, source } of allAnimationFiles()) {
		const frontmatter = extractFrontmatter(source);
		const body = source.slice(frontmatter.length);

		if (/\btargets\s*:/.test(frontmatter)) {
			legacyTargets.push(name);
		}
		if (/kind:\s*['"]derive['"]/.test(frontmatter)) {
			invalidDerive.push(name);
		}
		if (
			/(?:(?:i|idx|index)\s*===?\s*0|0\s*===?\s*(?:i|idx|index))\s*\?\s*['"](?:pointer:|bucket-pointer)/.test(
				source,
			)
		) {
			staticIndexZeroPointer.push(name);
		}

		// Verify every non-parameterized highlight target (no `:` or trailing `-<digit>`)
		// referenced in frontmatter `highlights` actually exists in the template/script.
		const targetNames = new Set<string>();
		for (const m of frontmatter.matchAll(/target:\s*['"]([a-zA-Z0-9_-]+)['"]/g)) {
			const t = m[1];
			if (!/-\d+$/.test(t)) {
				targetNames.add(t);
			}
		}
		for (const t of targetNames) {
			const hasTarget =
				body.includes(`data-teach-target="${t}"`) ||
				body.includes(`data-teach-target='${t}'`) ||
				body.includes(`"data-teach-target", "${t}"`) ||
				body.includes(`'data-teach-target', '${t}'`) ||
				body.includes(`"data-teach-target", '${t}'`) ||
				body.includes(`'data-teach-target', "${t}"`);
			if (!hasTarget) {
				danglingTargets.push(`${name}: ${t}`);
			}
		}
	}

	assert.deepEqual(legacyTargets, []);
	assert.deepEqual(invalidDerive, []);
	assert.deepEqual(staticIndexZeroPointer, []);
	assert.deepEqual(danglingTargets, []);
});

test("MajorityElementIIAnimation defines exp on every step and ProductExceptSelfAnimation avoids premature write", () => {
	const me2 = extractFrontmatter(
		readFileSync(new URL("MajorityElementIIAnimation.astro", componentsDir), "utf8"),
	);
	const me2StepsMatch = me2.match(/const steps(?:\s*:\s*[^=]+)?=\s*\[([\s\S]*)\];/);
	assert.ok(me2StepsMatch, "MajorityElementIIAnimation should declare steps array");
	const me2StepBlocks = me2StepsMatch[1].split(/\n\s*\},\s*\n\s*\{/);
	assert.ok(me2StepBlocks.length >= 10, "expected full candidate + verification trace in MajorityElementIIAnimation");
	for (const [idx, block] of me2StepBlocks.entries()) {
		assert.match(
			block,
			/\bexp:\s*(?:['"`])[^'"`]+(?:['"`])/,
			`MajorityElementIIAnimation step ${idx} must define non-empty exp`,
		);
	}

	const pes = extractFrontmatter(
		readFileSync(new URL("ProductExceptSelfAnimation.astro", componentsDir), "utf8"),
	);
	const pesStepsMatch = pes.match(/const steps(?:\s*:\s*[^=]+)?=\s*\[([\s\S]*)\];/);
	assert.ok(pesStepsMatch, "ProductExceptSelfAnimation should declare steps array");
	const pesStepBlocks = pesStepsMatch[1].split(/\n\s*\},\s*\n\s*\{/);
	const suffixP3Steps = pesStepBlocks.filter(
		(block) => /\bphase:\s*['"]suffix['"]/.test(block) && /\bp:\s*3\b/.test(block),
	);
	assert.ok(suffixP3Steps.length >= 1, "expected suffix p=3 step in ProductExceptSelfAnimation");
	for (const block of suffixP3Steps) {
		assert.match(block, /output:\s*\[\s*1,\s*2,\s*6,\s*24\s*\]/);
		assert.doesNotMatch(block, /output:\s*\[\s*1,\s*2,\s*30,\s*24\s*\]/);
	}
});

test("every ProblemBrief in pattern notes resolves an animation and noteAnimationById specs are well-formed", () => {
	const animRegistry = readFileSync(new URL("animations.ts", componentsDir), "utf8");
	const mappedSlugs = new Set([...animRegistry.matchAll(/"([0-9]+-[^"]+)":/g)].map((m) => m[1]));
	const patternsDir = new URL("../../notes/patterns/", import.meta.url);
	const missing: string[] = [];
	let total = 0;

	for (const file of readdirSync(patternsDir).filter((f) => f.endsWith(".mdx")).sort()) {
		const raw = readFileSync(new URL(file, patternsDir), "utf8");
		for (const m of raw.matchAll(/<ProblemBrief([\s\S]*?)>/g)) {
			total++;
			const attrs = m[1];
			const id = attrs.match(/id="([^"]+)"/)?.[1] ?? "";
			const localHref = attrs.match(/localHref="([^"]+)"/)?.[1];
			const slug = localHref?.match(/algorithms\/([^/?#]+)/)?.[1];
			const hasPublishedAnim = Boolean(slug && mappedSlugs.has(slug));
			const hasNoteAnim = Boolean(noteAnimationById[id]);
			if (!hasPublishedAnim && !hasNoteAnim) {
				missing.push(`${file}: ${id}`);
			}
		}
	}

	assert.ok(total >= 120, `expected at least 120 ProblemBrief entries, got ${total}`);
	assert.deepEqual(missing, []);

	for (const [id, spec] of Object.entries(noteAnimationById)) {
		assert.equal(spec.id, id, `spec id mismatch for ${id}`);
		assert.ok(spec.steps.length >= 2, `${id} should have at least 2 steps`);
		for (const [idx, step] of spec.steps.entries()) {
			assert.ok(typeof step.exp === "string" && step.exp.trim().length > 0, `${id} step ${idx} missing exp`);
			assert.ok(typeof step.reason === "string" && step.reason.trim().length > 0, `${id} step ${idx} missing reason`);
			assert.ok(Boolean(step.invariant), `${id} step ${idx} missing invariant`);
		}
	}

	// Ensure every animation host custom element tag matches AlgorithmPlayer's upgrade-wait suffixes.
	const badTags: string[] = [];
	for (const { name, source } of allAnimationFiles()) {
		for (const m of source.matchAll(/customElements\.define\(\s*['"]([^'"]+)['"]/g)) {
			const tag = m[1];
			if (!tag.endsWith("-visuals") && !tag.endsWith("-viz") && !tag.endsWith("-player")) {
				badTags.push(`${name}: ${tag}`);
			}
		}
	}
	assert.deepEqual(badTags, []);
});
