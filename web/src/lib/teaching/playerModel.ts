import type { FormulaTone, TeachingAction, TeachingStep } from "./types";

export const PLAYBACK_SPEEDS = [0.5, 1, 1.5, 2] as const;
export const BASE_STEP_MS = 1400;

export type DecisionTone = "info" | "success" | "warning" | "danger";

export type DecisionSpec = {
	title: string;
	body: string;
	tone: DecisionTone;
};

export type RenderedFormulaToken = {
	id: string;
	text: string;
	tone: FormulaTone;
	emphasized: boolean;
};

export type RenderedFormula =
	| { kind: "text"; text: string }
	| { kind: "tokens"; tokens: RenderedFormulaToken[] };

const ACTION_LABELS: Record<TeachingAction, string> = {
	compare: "Compare",
	write: "Write",
	discard: "Discard",
	confirm: "Confirm",
	expand: "Expand",
	shrink: "Shrink",
	swap: "Swap",
	derive: "Derive",
};

export function clampStepIndex(index: number, totalSteps: number): number {
	if (totalSteps <= 0) return 0;
	return Math.max(0, Math.min(totalSteps - 1, Math.trunc(index)));
}

export function getStepIntervalMs(speed: number): number {
	if (!Number.isFinite(speed) || speed <= 0) return BASE_STEP_MS;
	return Math.round(BASE_STEP_MS / speed);
}

export function nextPlaybackSpeed(current: number): number {
	const idx = PLAYBACK_SPEEDS.findIndex((s) => s === current);
	if (idx === -1) return PLAYBACK_SPEEDS[1];
	return PLAYBACK_SPEEDS[(idx + 1) % PLAYBACK_SPEEDS.length];
}

export function formatSpeedLabel(speed: number): string {
	return `${speed}×`;
}

export function getExplanationText(step: TeachingStep | undefined): string {
	if (!step) return "";
	const text = step.explanation || step.exp || "";
	return typeof text === "string" ? text : String(text);
}

export function getActionBadge(
	step: TeachingStep | undefined,
): { action: TeachingAction; label: string } | null {
	const action = step?.action;
	if (!action || !(action in ACTION_LABELS)) return null;
	return { action, label: ACTION_LABELS[action] };
}

export function getInvariantLines(step: TeachingStep | undefined): string[] {
	if (!step?.invariant) return [];
	const raw = Array.isArray(step.invariant) ? step.invariant : [step.invariant];
	return raw.filter((line): line is string => typeof line === "string" && line.trim().length > 0);
}

export function getDecisionSpec(step: TeachingStep | undefined): DecisionSpec | null {
	if (!step) return null;
	// Mirror the title's precedence: when a step supplies an explicit callout,
	// its body belongs with its title rather than pairing with `reason`.
	const body = step.callout?.body ?? step.reason ?? "";
	if (!body || !body.trim()) return null;

	const title = step.callout?.title ?? "Why";
	const tone: DecisionTone = step.callout?.tone ?? "info";
	return { title, body, tone };
}

export function getFormulaSpec(step: TeachingStep | undefined): RenderedFormula | null {
	if (!step?.formula) return null;

	if (typeof step.formula === "string") {
		const trimmed = step.formula.trim();
		return trimmed ? { kind: "text", text: trimmed } : null;
	}

	if (Array.isArray(step.formula.tokens) && step.formula.tokens.length > 0) {
		const emphasized = new Set(step.formula.emphasis ?? []);
		return {
			kind: "tokens",
			tokens: step.formula.tokens.map((token) => ({
				id: token.id,
				text: token.text,
				tone: token.tone ?? "accent",
				emphasized: emphasized.has(token.id),
			})),
		};
	}

	if (typeof step.formula.latex === "string" && step.formula.latex.trim()) {
		return { kind: "text", text: step.formula.latex.trim() };
	}

	return null;
}
