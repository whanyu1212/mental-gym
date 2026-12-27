export type CellAnchor = {
	centerX: number;
};

export type PointerInput = {
	name: string;
	index: number;
	width: number;
};

export type PointerPlacement = {
	name: string;
	visible: boolean;
	x: number;
};

const CO_LOCATED_GAP_PX = 4;

/**
 * Computes horizontal left-edge offsets (px) for gliding pointer badges along
 * a track below an array row. Pointers targeting the same cell are centered
 * side-by-side so co-located markers (e.g. left === right) never overlap.
 */
export function computePointerPositions(
	anchors: readonly CellAnchor[],
	pointers: readonly PointerInput[],
	gapPx: number = CO_LOCATED_GAP_PX,
): PointerPlacement[] {
	const groups = new Map<number, PointerInput[]>();

	for (const ptr of pointers) {
		if (ptr.index >= 0 && ptr.index < anchors.length) {
			const bucket = groups.get(ptr.index) ?? [];
			bucket.push(ptr);
			groups.set(ptr.index, bucket);
		}
	}

	const placementByName = new Map<string, PointerPlacement>();

	for (const [index, group] of groups.entries()) {
		const anchor = anchors[index];
		const totalWidth =
			group.reduce((sum, item) => sum + item.width, 0) +
			gapPx * Math.max(0, group.length - 1);
		let cursor = Math.max(0, anchor.centerX - totalWidth / 2);

		for (const item of group) {
			placementByName.set(item.name, {
				name: item.name,
				visible: true,
				x: Math.round(cursor * 10) / 10,
			});
			cursor += item.width + gapPx;
		}
	}

	return pointers.map(
		(ptr) =>
			placementByName.get(ptr.name) ?? {
				name: ptr.name,
				visible: false,
				x: 0,
			},
	);
}

/**
 * Measures cell horizontal centers relative to `track` and applies compositor-
 * friendly `translateX` transforms to each pointer badge.
 */
export function positionPointersOnTrack(
	cells: readonly HTMLElement[],
	track: HTMLElement,
	badges: ReadonlyArray<{ name: string; element: HTMLElement; index: number }>,
): void {
	if (cells.length === 0 || badges.length === 0) return;
	const trackRect = track.getBoundingClientRect();
	if (trackRect.width === 0) return;

	const anchors: CellAnchor[] = cells.map((cell) => {
		const rect = cell.getBoundingClientRect();
		return {
			centerX: rect.left - trackRect.left + rect.width / 2,
		};
	});

	const inputs: PointerInput[] = badges.map(({ name, element, index }) => ({
		name,
		index,
		width: element.offsetWidth || 24,
	}));

	const placements = computePointerPositions(anchors, inputs);

	placements.forEach((placement, i) => {
		const el = badges[i].element;
		el.dataset.active = placement.visible ? "true" : "false";
		el.setAttribute("aria-hidden", placement.visible ? "false" : "true");
		if (placement.visible) {
			el.style.transform = `translate3d(${placement.x}px, 0, 0)`;
		}
	});
}
