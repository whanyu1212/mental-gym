import {
	coreAndCapstoneForTrack,
	modulesForTrack,
	type PillarId,
	type RoadmapModule,
	type RoadmapTrack,
	type SkillPillar,
	type TrackId,
} from "../data/roadmap.ts";

export interface RoadmapLinkedNote {
	id: string;
	title: string;
	description?: string;
	category?: string;
	kind?: "concept" | "course" | "weekly-review" | "template";
	status?: "wip" | "stable";
	order?: number;
	moduleId?: string;
}

export interface RawNoteEntry {
	id: string;
	data: Omit<RoadmapLinkedNote, "id">;
}

export type PillarCoverageLevel = "deep" | "core" | "foundation" | "light";

export interface PillarCoverageCell {
	trackId: TrackId;
	level: PillarCoverageLevel;
	moduleCount: number;
	firstModuleId?: string;
}

export interface PillarMatrixRow {
	pillar: SkillPillar;
	noteCount: number;
	cells: PillarCoverageCell[];
}

export function toLinkedNotes(entries: readonly RawNoteEntry[]): RoadmapLinkedNote[] {
	return entries.map((entry) => ({
		id: entry.id,
		title: entry.data.title,
		description: entry.data.description,
		category: entry.data.category,
		kind: entry.data.kind,
		status: entry.data.status,
		order: entry.data.order,
		moduleId: entry.data.moduleId,
	}));
}

export function isPublishableRoadmapNote(note: RoadmapLinkedNote): boolean {
	return note.category !== "Meta" && note.kind !== "template";
}

export function notesForModule(notes: readonly RoadmapLinkedNote[], moduleId: string): RoadmapLinkedNote[] {
	return notes
		.filter((note) => isPublishableRoadmapNote(note) && note.moduleId === moduleId)
		.sort((a, b) => {
			const statusRank = (status?: "wip" | "stable") => (status === "stable" ? 0 : status === "wip" ? 1 : 2);
			return (
				statusRank(a.status) - statusRank(b.status) ||
				(a.order ?? 99) - (b.order ?? 99) ||
				a.title.localeCompare(b.title)
			);
		});
}

export function noteCountForModules(
	notes: readonly RoadmapLinkedNote[],
	moduleIds: readonly string[],
): number {
	const allowed = new Set(moduleIds);
	let count = 0;
	for (const note of notes) {
		if (isPublishableRoadmapNote(note) && note.moduleId && allowed.has(note.moduleId)) {
			count += 1;
		}
	}
	return count;
}

export function noteCountByPillar(
	notes: readonly RoadmapLinkedNote[],
	modules: readonly RoadmapModule[],
): Record<PillarId, number> {
	const counts: Record<PillarId, number> = {
		"applied-ai-agents": 0,
		"rl-post-training": 0,
		"llm-internals": 0,
		"ml-systems": 0,
		foundations: 0,
	};
	const moduleById = new Map(modules.map((module) => [module.id, module]));

	for (const note of notes) {
		if (!isPublishableRoadmapNote(note) || !note.moduleId) continue;
		const module = moduleById.get(note.moduleId);
		if (module?.pillarId) counts[module.pillarId] += 1;
	}

	return counts;
}

export function noteCountForTrack(
	notes: readonly RoadmapLinkedNote[],
	track: RoadmapTrack,
	options: { includeFoundations?: boolean } = {},
): number {
	const trackModules = options.includeFoundations
		? modulesForTrack(track)
		: coreAndCapstoneForTrack(track);
	return noteCountForModules(
		notes,
		trackModules.map((module) => module.id),
	);
}

export function pillarCoverageMatrix(
	tracks: readonly RoadmapTrack[],
	pillars: readonly SkillPillar[],
	modules: readonly RoadmapModule[],
	notes: readonly RoadmapLinkedNote[],
): PillarMatrixRow[] {
	const countsByPillar = noteCountByPillar(notes, modules);

	return pillars.map((pillar) => {
		const cells: PillarCoverageCell[] = tracks.map((track) => {
			if (pillar.id === "foundations") {
				const matched = modulesForTrack(track).filter((module) => module.pillarId === "foundations");
				return {
					trackId: track.id,
					level: "foundation",
					moduleCount: matched.length,
					firstModuleId: matched[0]?.id,
				};
			}

			const matched = coreAndCapstoneForTrack(track).filter((module) => module.pillarId === pillar.id);
			const moduleCount = matched.length;
			const level: PillarCoverageLevel =
				moduleCount >= 3 ? "deep" : moduleCount >= 1 ? "core" : "light";

			return {
				trackId: track.id,
				level,
				moduleCount,
				firstModuleId: matched[0]?.id,
			};
		});

		return {
			pillar,
			noteCount: countsByPillar[pillar.id],
			cells,
		};
	});
}
