export const NOTE_DOMAINS = [
	{
		id: "ai-ml",
		label: "AI, RL & ML",
		categories: [
			"Agents",
			"Reinforcement Learning",
			"LLMs",
			"Machine Learning",
			"Recommendation Systems",
		],
	},
	{
		id: "system-design",
		label: "System Design",
		categories: ["System Design"],
	},
	{
		id: "dsa",
		label: "DSA & Complexity",
		categories: ["Complexity", "Patterns"],
	},
	{
		id: "languages",
		label: "Languages",
		categories: ["Languages"],
	},
] as const;

export type NoteDomainId = (typeof NOTE_DOMAINS)[number]["id"];

export const CATEGORY_ORDER = [
	"Agents",
	"Reinforcement Learning",
	"LLMs",
	"Machine Learning",
	"System Design",
	"Recommendation Systems",
	"Complexity",
	"Patterns",
	"Languages",
] as const;

const categoryToDomain = new Map<string, NoteDomainId>(
	NOTE_DOMAINS.flatMap((domain) =>
		domain.categories.map((category) => [category, domain.id] as const),
	),
);

export function noteDomainId(category: string): NoteDomainId | "other" {
	return categoryToDomain.get(category) ?? "other";
}
