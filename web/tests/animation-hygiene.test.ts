import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import test from "node:test";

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
 * Covers all problem animations registered in `web/src/data/animations.ts`:
 * every `*Animation.astro` plus the two problem-wired note visualizations
 * (`PrefixSumHashmapViz.astro` and `PrefixXorViz.astro`).
 */
function problemAnimationFiles(): { name: string; source: string }[] {
	const rootFiles = readdirSync(componentsDir)
		.filter((name) => name.endsWith("Animation.astro"))
		.sort()
		.map((name) => ({
			name,
			source: readFileSync(new URL(name, componentsDir), "utf8"),
		}));

	const noteAnimations = ["notes/PrefixSumHashmapViz.astro", "notes/PrefixXorViz.astro"].map(
		(rel) => ({
			name: rel,
			source: readFileSync(new URL(rel, componentsDir), "utf8"),
		}),
	);

	return [...rootFiles, ...noteAnimations];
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

	for (const { name, source } of problemAnimationFiles()) {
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

	for (const { name, source } of problemAnimationFiles()) {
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
	assert.ok(me2StepBlocks.length >= 17, "expected all 17 steps in MajorityElementIIAnimation");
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
		assert.doesNotMatch(block, /output:\s*\[\s*1,\s*1,\s*2,\s*6\s*\]/);
	}
});
