export type StudyTabId = "core" | "extensions" | "reference" | "all";
export type SectionTabId = Exclude<StudyTabId, "all">;

export interface SectionMeta {
	tab: SectionTabId;
	label: string;
	badge?: string;
}

export interface SprintMeta {
	id: string;
	tab: SectionTabId;
	title: string;
	num: string;
	time?: string;
	anchorId?: string;
}

export interface NoteStudyState {
	tab: StudyTabId;
	focus: boolean;
	activeSprintId: string | null;
	completed: string[];
}

export interface StorageLike {
	getItem(key: string): string | null;
	setItem(key: string, value: string): void;
}

export const GLOBAL_PREFS_KEY = "mental-gym:note-study-prefs:v1";
export const NOTE_PROGRESS_PREFIX = "mental-gym:note-study-progress:v1:";

const VALID_TABS: ReadonlySet<string> = new Set([
	"core",
	"extensions",
	"reference",
	"all",
]);

function isStudyTabId(value: unknown): value is StudyTabId {
	return typeof value === "string" && VALID_TABS.has(value);
}

export function sprintsForTab(
	tab: StudyTabId,
	sprints: readonly SprintMeta[],
): SprintMeta[] {
	if (tab === "all") return [...sprints];
	if (tab === "reference") return [];
	return sprints.filter((sprint) => sprint.tab === tab);
}

function firstSprintId(
	tab: StudyTabId,
	sprints: readonly SprintMeta[],
): string | null {
	return sprintsForTab(tab, sprints)[0]?.id ?? null;
}

export function loadNoteStudyState(
	noteId: string,
	sections: readonly SectionMeta[],
	sprints: readonly SprintMeta[],
	storage?: StorageLike | null,
): NoteStudyState {
	const availableTabs = new Set<StudyTabId>([
		...sections.map((section) => section.tab),
		"all",
	]);
	const sprintIds = new Set(sprints.map((sprint) => sprint.id));

	let tab: StudyTabId = availableTabs.has("core")
		? "core"
		: (sections[0]?.tab ?? "all");
	let focus = false;
	let completed: string[] = [];

	if (storage) {
		try {
			const rawPrefs = storage.getItem(GLOBAL_PREFS_KEY);
			if (rawPrefs) {
				const parsed: unknown = JSON.parse(rawPrefs);
				if (parsed && typeof parsed === "object") {
					const prefs = parsed as { tab?: unknown; focus?: unknown };
					if (isStudyTabId(prefs.tab) && availableTabs.has(prefs.tab)) {
						tab = prefs.tab;
					}
					if (typeof prefs.focus === "boolean") {
						focus = prefs.focus;
					}
				}
			}
		} catch {
			// Ignore malformed storage data and fall back to defaults.
		}

		try {
			const rawProgress = storage.getItem(`${NOTE_PROGRESS_PREFIX}${noteId}`);
			if (rawProgress) {
				const parsed: unknown = JSON.parse(rawProgress);
				if (Array.isArray(parsed)) {
					completed = parsed.filter(
						(id): id is string => typeof id === "string" && sprintIds.has(id),
					);
				}
			}
		} catch {
			// Ignore malformed storage data.
		}
	}

	const visible = sprintsForTab(tab, sprints);
	if (focus && visible.length === 0) {
		focus = false;
	}

	return {
		tab,
		focus,
		activeSprintId: firstSprintId(tab, sprints),
		completed: Array.from(new Set(completed)),
	};
}

export function saveNoteStudyState(
	noteId: string,
	state: NoteStudyState,
	storage?: StorageLike | null,
): void {
	if (!storage) return;
	try {
		storage.setItem(
			GLOBAL_PREFS_KEY,
			JSON.stringify({ tab: state.tab, focus: state.focus }),
		);
		storage.setItem(
			`${NOTE_PROGRESS_PREFIX}${noteId}`,
			JSON.stringify(state.completed),
		);
	} catch {
		// Storage quota or privacy mode can reject writes; fail silently.
	}
}

export function setStudyTab(
	state: NoteStudyState,
	tab: StudyTabId,
	sprints: readonly SprintMeta[],
): NoteStudyState {
	const visible = sprintsForTab(tab, sprints);
	const focus = visible.length === 0 ? false : state.focus;
	const keepActive =
		state.activeSprintId !== null &&
		visible.some((sprint) => sprint.id === state.activeSprintId);

	return {
		...state,
		tab,
		focus,
		activeSprintId: keepActive ? state.activeSprintId : (visible[0]?.id ?? null),
	};
}

export function toggleFocusMode(
	state: NoteStudyState,
	sprints: readonly SprintMeta[],
): NoteStudyState {
	if (state.focus) {
		return { ...state, focus: false };
	}

	// Turning Focus ON while viewing Cheat Sheet switches to Core so a sprint is shown.
	let targetTab: StudyTabId = state.tab;
	let visible = sprintsForTab(targetTab, sprints);
	if (visible.length === 0) {
		targetTab = sprints[0]?.tab ?? "core";
		visible = sprintsForTab(targetTab, sprints);
	}
	if (visible.length === 0) {
		return { ...state, focus: false };
	}

	const nextIncomplete = visible.find(
		(sprint) => !state.completed.includes(sprint.id),
	);
	const keepActive =
		state.activeSprintId !== null &&
		visible.some((sprint) => sprint.id === state.activeSprintId);

	return {
		...state,
		tab: targetTab,
		focus: true,
		activeSprintId: keepActive
			? state.activeSprintId
			: (nextIncomplete?.id ?? visible[0].id),
	};
}

export function selectActiveSprint(
	state: NoteStudyState,
	sprintId: string,
	sprints: readonly SprintMeta[],
): NoteStudyState {
	const target = sprints.find((sprint) => sprint.id === sprintId);
	if (!target) return state;

	const tab =
		state.tab === "all" || state.tab === target.tab ? state.tab : target.tab;
	return {
		...state,
		tab,
		activeSprintId: target.id,
	};
}

export function stepFocusSprint(
	state: NoteStudyState,
	delta: -1 | 1,
	sprints: readonly SprintMeta[],
): NoteStudyState {
	const visible = sprintsForTab(state.tab, sprints);
	if (visible.length === 0) return state;

	const currentIndex = Math.max(
		0,
		visible.findIndex((sprint) => sprint.id === state.activeSprintId),
	);
	const nextIndex = Math.min(
		visible.length - 1,
		Math.max(0, currentIndex + delta),
	);

	return {
		...state,
		activeSprintId: visible[nextIndex].id,
	};
}

export function toggleSprintCompleted(
	state: NoteStudyState,
	sprintId: string,
): NoteStudyState {
	const set = new Set(state.completed);
	if (set.has(sprintId)) {
		set.delete(sprintId);
	} else {
		set.add(sprintId);
	}
	return {
		...state,
		completed: Array.from(set),
	};
}

export function revealTarget(
	state: NoteStudyState,
	targetTab: SectionTabId | null,
	targetSprintId: string | null,
	sprints: readonly SprintMeta[],
): NoteStudyState {
	let next = state;

	if (targetTab && next.tab !== "all" && next.tab !== targetTab) {
		next = setStudyTab(next, targetTab, sprints);
	}

	if (targetSprintId) {
		next = selectActiveSprint(next, targetSprintId, sprints);
	} else if (targetTab !== null && next.focus) {
		next = { ...next, focus: false };
	}

	return next;
}

export interface VisibilityPlan {
	visibleTabs: Set<SectionTabId>;
	visibleSprintIds: Set<string>;
	showCheckpoints: boolean;
	focusSprints: SprintMeta[];
	activeFocusIndex: number;
}

export function computeVisibility(
	state: NoteStudyState,
	sections: readonly SectionMeta[],
	sprints: readonly SprintMeta[],
): VisibilityPlan {
	const focusSprints = sprintsForTab(state.tab, sprints);

	if (state.focus && focusSprints.length > 0) {
		const idx = Math.max(
			0,
			focusSprints.findIndex((sprint) => sprint.id === state.activeSprintId),
		);
		const active = focusSprints[idx];
		return {
			visibleTabs: new Set<SectionTabId>([active.tab]),
			visibleSprintIds: new Set<string>([active.id]),
			showCheckpoints: false,
			focusSprints,
			activeFocusIndex: idx,
		};
	}

	const visibleTabs = new Set<SectionTabId>(
		state.tab === "all"
			? sections.map((section) => section.tab)
			: sections
					.filter((section) => section.tab === state.tab)
					.map((section) => section.tab),
	);

	const visibleSprintIds = new Set<string>(
		sprints
			.filter((sprint) => visibleTabs.has(sprint.tab))
			.map((sprint) => sprint.id),
	);

	return {
		visibleTabs,
		visibleSprintIds,
		showCheckpoints: true,
		focusSprints,
		activeFocusIndex: Math.max(
			0,
			focusSprints.findIndex((sprint) => sprint.id === state.activeSprintId),
		),
	};
}
