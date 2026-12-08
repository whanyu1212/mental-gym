import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { JSDOM } from "jsdom";

import { noteId } from "../src/lib/note-id.ts";

const distRoot = fileURLToPath(new URL("../dist/", import.meta.url));
const distNotes = path.join(distRoot, "notes");
const notesRoot = fileURLToPath(new URL("../../notes/", import.meta.url));

function collectMdxStudyRoutes(dir: string, prefix = ""): Set<string> {
	const routes = new Set<string>();
	for (const entry of readdirSync(dir, { withFileTypes: true })) {
		const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
		if (entry.isDirectory()) {
			if (rel === "templates" || rel === "roadmap/examples") continue;
			for (const r of collectMdxStudyRoutes(path.join(dir, entry.name), rel)) {
				routes.add(r);
			}
		} else if (entry.name.endsWith(".mdx")) {
			const text = readFileSync(path.join(dir, entry.name), "utf8");
			const fence = text.match(/^---\n([\s\S]*?)\n---/);
			const slug = fence?.[1].match(/^slug:\s*(.+?)\s*$/m)?.[1].replace(/^["']|["']$/g, "");
			routes.add(noteId(rel, slug ? { slug } : {}));
		}
	}
	return routes;
}

const STUDY_ROUTES = collectMdxStudyRoutes(notesRoot);
const PROSE_ONLY_ROUTES = new Set([
	"readme",
	"recommendation-system/readme",
	"templates/course-note",
	"templates/weekly-review",
	"templates/weekly-review-example",
	"roadmap/examples/foundation-01-course-note",
]);

function walkNoteRoutes(dir: string, rel = ""): string[] {
	const out: string[] = [];
	for (const entry of readdirSync(dir, { withFileTypes: true })) {
		if (entry.isDirectory()) {
			out.push(...walkNoteRoutes(path.join(dir, entry.name), rel ? `${rel}/${entry.name}` : entry.name));
		} else if (entry.name === "index.html" && rel) {
			out.push(rel);
		}
	}
	return out.sort();
}

const domCache = new Map<string, Document>();
function getDocument(htmlPath: string): Document {
	let doc = domCache.get(htmlPath);
	if (!doc) {
		doc = new JSDOM(readFileSync(htmlPath, "utf8")).window.document;
		domCache.set(htmlPath, doc);
	}
	return doc;
}

const noteRoutes = walkNoteRoutes(distNotes);

test("every built .mdx study note renders study shell, launchpad, valid sprints, and clean Markdown/KaTeX", () => {
	let studyNotesCount = 0;

	for (const route of noteRoutes) {
		const htmlPath = path.join(distNotes, route, "index.html");
		const doc = getDocument(htmlPath);
		const article = doc.querySelector("article.prose");
		assert.ok(article, `${route}: missing article.prose`);
		assert.equal(doc.querySelectorAll(".katex-error").length, 0, `${route}: contains .katex-error`);

		for (const block of article.querySelectorAll("p, li, blockquote, td, th, h1, h2, h3, h4")) {
			const clone = block.cloneNode(true) as Element;
			for (const el of clone.querySelectorAll("pre, code, script, style, svg, .katex")) {
				el.remove();
			}
			const text = clone.textContent ?? "";
			assert.equal(text.includes("|---"), false, `${route}: unrendered table syntax`);
			assert.equal(text.includes("```"), false, `${route}: unrendered code fence`);
			assert.equal(text.includes("**"), false, `${route}: unrendered bold markers in "${text.trim().slice(0, 80)}"`);
		}

		for (const table of article.querySelectorAll("table")) {
			const thCount = table.querySelectorAll("thead tr th").length;
			if (!thCount) continue;
			for (const tr of table.querySelectorAll("tbody tr")) {
				const cellCount = [...tr.children].filter((el) => el.tagName === "TD" || el.tagName === "TH").length;
				assert.equal(cellCount, thCount, `${route}: table row cell count (${cellCount}) != header count (${thCount})`);
			}
		}

		for (const sum of article.querySelectorAll("summary")) {
			if (sum.classList.contains("checkpoint__summary")) continue;
			assert.equal(
				sum.querySelector("code a, code strong, code em, code del"),
				null,
				`${route}: markdown formatting leaked into <summary><code>: ${sum.innerHTML}`,
			);
			for (const codeEl of sum.querySelectorAll("code")) {
				assert.equal(
					/—/.test(codeEl.textContent ?? ""),
					false,
					`${route}: smartypants em-dash corrupted <summary><code>: ${codeEl.textContent}`,
				);
			}
		}

		if (PROSE_ONLY_ROUTES.has(route) || !STUDY_ROUTES.has(route)) {
			assert.equal(doc.querySelector("note-study-shell"), null, `${route}: prose-only note must not render study shell`);
			continue;
		}

		studyNotesCount += 1;
		assert.ok(doc.querySelector("note-study-shell"), `${route}: missing <note-study-shell>`);
		assert.ok(doc.querySelector(".note-launchpad"), `${route}: missing .note-launchpad`);

		const sections = [...doc.querySelectorAll("[data-study-tab]")];
		const tabIds = sections.map((el) => el.getAttribute("data-study-tab"));
		assert.ok(tabIds.includes("core"), `${route}: missing core StudySection`);
		assert.ok(tabIds.includes("reference"), `${route}: missing reference StudySection`);

		const sprints = [...doc.querySelectorAll("[data-sprint-id]")];
		assert.ok(sprints.length > 0, `${route}: expected at least one PatternSprint`);

		const sprintIds = new Set<string>();
		for (const sprint of sprints) {
			const id = sprint.getAttribute("data-sprint-id") ?? "";
			const sprintTab = sprint.getAttribute("data-sprint-tab");
			assert.ok(id.length > 0, `${route}: empty data-sprint-id`);
			assert.equal(sprintIds.has(id), false, `${route}: duplicate sprint id ${id}`);
			sprintIds.add(id);
			assert.ok(
				sprint.querySelector("h2[id], h3[id], h4[id]"),
				`${route}: sprint ${id} must contain a heading with id for the progress rail`,
			);
			assert.equal(
				sprint.closest("[data-study-tab]")?.getAttribute("data-study-tab"),
				sprintTab,
				`${route}: sprint ${id} must sit inside matching StudySection (expected ${sprintTab})`,
			);
		}

		const hasExtensions = tabIds.includes("extensions");
		const hasExtJump = Boolean(doc.querySelector('[data-study-jump="extensions"]'));
		assert.equal(hasExtJump, hasExtensions, `${route}: extensions jump button mismatch`);

		const coreCount = doc.querySelectorAll('[data-sprint-tab="core"]').length;
		const extCount = doc.querySelectorAll('[data-sprint-tab="extensions"]').length;
		assert.match(
			doc.querySelector('[data-study-jump="core"]')?.textContent ?? "",
			new RegExp(`\\(${coreCount} sprint`),
			`${route}: launchpad core count mismatch`,
		);
		if (hasExtensions) {
			assert.match(
				doc.querySelector('[data-study-jump="extensions"]')?.textContent ?? "",
				new RegExp(`\\(${extCount}\\)`),
				`${route}: launchpad extensions count mismatch`,
			);
		}
	}

	assert.equal(studyNotesCount, STUDY_ROUTES.size, `expected ${STUDY_ROUTES.size} study-mode notes, got ${studyNotesCount}`);
	assert.ok(studyNotesCount >= 39, `expected at least 39 study-mode notes, got ${studyNotesCount}`);
});

test("all internal relative links and #anchors in built notes resolve to existing pages and IDs", () => {
	for (const route of noteRoutes) {
		const htmlPath = path.join(distNotes, route, "index.html");
		const article = getDocument(htmlPath).querySelector("article.prose")!;

		for (const link of article.querySelectorAll("a[href]")) {
			const href = link.getAttribute("href");
			assert.ok(href !== null && href.trim().length > 0, `${route}: empty href in ${link.outerHTML}`);
			if (href.startsWith("http://") || href.startsWith("https://") || href.startsWith("mailto:")) {
				continue;
			}
			const [relPath, hash] = href.split("#");
			let targetPath: string;
			if (!relPath) {
				targetPath = htmlPath;
			} else {
				let resolved: string;
				if (relPath.startsWith("/")) {
					assert.ok(
						relPath.startsWith("/mental-gym/"),
						`${route}: root-relative link ${href} must include /mental-gym/ base prefix`,
					);
					resolved = relPath.replace(/^\/mental-gym\//, "");
				} else {
					resolved = path.posix.normalize(path.posix.join("notes", route, relPath));
				}
				const indexCandidate = path.join(distRoot, resolved, "index.html");
				const fileCandidate = path.join(distRoot, resolved);
				if (existsSync(indexCandidate)) {
					targetPath = indexCandidate;
				} else if (existsSync(fileCandidate) && statSync(fileCandidate).isFile()) {
					targetPath = fileCandidate;
				} else {
					assert.fail(`${route}: broken internal link ${href}`);
				}
			}

			if (hash) {
				const decoded = decodeURIComponent(hash);
				assert.ok(
					getDocument(targetPath).getElementById(decoded),
					`${route}: broken anchor ${href} (missing #${decoded} in ${path.relative(distRoot, targetPath)})`,
				);
			}
		}
	}
});
