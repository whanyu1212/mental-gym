import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import { JSDOM } from "jsdom";

const distRoot = new URL("../dist/", import.meta.url).pathname;
const distNotes = path.join(distRoot, "notes");

const SKIP_ROUTES = new Set([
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

test("every published study note renders study shell, launchpad, valid sprints, and clean KaTeX/Markdown", () => {
	let studyNotesCount = 0;

	for (const route of noteRoutes) {
		const htmlPath = path.join(distNotes, route, "index.html");
		const doc = getDocument(htmlPath);
		const article = doc.querySelector("article.prose");
		assert.ok(article, `${route}: missing article.prose`);
		assert.equal(doc.querySelectorAll(".katex-error").length, 0, `${route}: contains .katex-error`);

		for (const p of article.querySelectorAll("p")) {
			const text = p.textContent ?? "";
			assert.equal(text.includes("|---"), false, `${route}: unrendered table syntax in paragraph`);
			assert.equal(text.includes("```"), false, `${route}: unrendered code fence in paragraph`);
		}

		if (SKIP_ROUTES.has(route)) {
			assert.equal(doc.querySelector("note-study-shell"), null, `${route}: skipped note must not render study shell`);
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
			assert.ok(id.length > 0, `${route}: empty data-sprint-id`);
			assert.equal(sprintIds.has(id), false, `${route}: duplicate sprint id ${id}`);
			sprintIds.add(id);
			assert.ok(
				sprint.querySelector("h2[id], h3[id], h4[id]"),
				`${route}: sprint ${id} must contain a heading with id for the progress rail`,
			);
			assert.equal(
				sprint.closest('[data-study-tab="reference"]'),
				null,
				`${route}: sprint ${id} must not be placed inside reference StudySection`,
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

	assert.equal(studyNotesCount, 39, `expected 39 study-mode notes, got ${studyNotesCount}`);
});

test("all internal relative links and #anchors in built notes resolve to existing pages and IDs", () => {
	for (const route of noteRoutes) {
		const htmlPath = path.join(distNotes, route, "index.html");
		const article = getDocument(htmlPath).querySelector("article.prose")!;

		for (const link of article.querySelectorAll("a[href]")) {
			const href = link.getAttribute("href");
			if (!href || href.startsWith("http://") || href.startsWith("https://") || href.startsWith("mailto:")) {
				continue;
			}
			const [relPath, hash] = href.split("#");
			let targetPath: string;
			if (!relPath) {
				targetPath = htmlPath;
			} else {
				const resolved = relPath.startsWith("/mental-gym/")
					? relPath.replace(/^\/mental-gym\//, "")
					: relPath.startsWith("/")
						? relPath.replace(/^\//, "")
						: path.posix.normalize(path.posix.join("notes", route, relPath));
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
