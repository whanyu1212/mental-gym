import { specializationModules, trackSchedules } from "./roadmapCurricula.ts";

export const PILLAR_IDS = [
	"applied-ai-agents",
	"rl-post-training",
	"llm-internals",
	"ml-systems",
	"foundations",
] as const;

export const TRACK_IDS = [
	"all-rounder",
	"applied-ai",
	"model-post-training",
	"ml-infrastructure",
] as const;

export type PillarId = (typeof PILLAR_IDS)[number];
export type TrackId = (typeof TRACK_IDS)[number];
export type RoadmapPhase = "foundation" | "core" | "capstone";
export type ModuleLevel = "foundation" | "core" | "frontier";
export type ModuleEffort = "compact" | "standard" | "deep";
export type SourceKind = "course" | "book" | "guide" | "codebase";
export type ExerciseDomain = "algorithm" | "ml" | "sql" | "note" | "system-design";

export interface SkillPillar {
	id: PillarId;
	title: string;
	shortTitle: string;
	description: string;
	skills: string[];
}

export interface Course {
	id: string;
	code: string;
	title: string;
	kind: SourceKind;
	offering: string;
	url: string;
	accessNotes: string;
	computeNotes: string;
}

export interface CourseSelection {
	courseId: string;
	selection: string;
}

export interface ExerciseReference {
	domain: ExerciseDomain;
	slug: string;
	label: string;
}

export interface RoadmapModule {
	id: string;
	pillarId?: PillarId;
	phase: RoadmapPhase;
	level: ModuleLevel;
	effort: ModuleEffort;
	title: string;
	summary: string;
	prerequisiteIds: string[];
	resources: CourseSelection[];
	exercises: ExerciseReference[];
	deliverable: string;
	evidence: string[];
	stretch?: string[];
}

export interface RoadmapTrack {
	id: TrackId;
	title: string;
	shortTitle: string;
	description: string;
	audience: string;
	targetRoles: string[];
	foundationIds: string[];
	coreIds: string[];
	capstoneIds: string[];
}

export interface ReferenceCatalog {
	algorithm: ReadonlySet<string>;
	ml: ReadonlySet<string>;
	sql: ReadonlySet<string>;
	note: ReadonlySet<string>;
	"system-design": ReadonlySet<string>;
}

export const pillars: SkillPillar[] = [
	{
		id: "applied-ai-agents",
		title: "Applied AI & Agent Systems",
		shortTitle: "Applied AI & Agents",
		description: "Build grounded retrieval, reliable tool harnesses, context engineering, trajectory evals, and agent security boundaries.",
		skills: ["Hybrid RAG & ranking", "Agent harnesses & MCP", "Context engineering", "Trajectory & LLM-judge evals", "Guardrails & security"],
	},
	{
		id: "rl-post-training",
		title: "RL, Post-Training & Self-Improving Agents",
		shortTitle: "RL & Post-Training",
		description: "Move from prompting models to improving them via policy gradients, PPO, preference optimization, verifiers, and test-time compute.",
		skills: ["MDPs & Bellman / TD", "Policy gradients & PPO", "SFT, RLHF & DPO", "Verifiers & PRMs", "GRPO / RLVR & test-time compute"],
	},
	{
		id: "llm-internals",
		title: "LLM Internals & Modeling",
		shortTitle: "LLM Internals",
		description: "Understand tokenization, modern Transformer blocks, training stability, scaling laws, and empirical deep learning behavior from scratch.",
		skills: ["BPE & embeddings", "RoPE, GQA, RMSNorm & MoE", "Causal attention & decoding", "Optimizer dynamics", "Scaling laws & ablations"],
	},
	{
		id: "ml-systems",
		title: "ML & Inference Systems",
		shortTitle: "ML Systems",
		description: "Reason about GPU rooflines, KV-cache memory, batching, distributed parallelism, data contracts, monitoring, and drift.",
		skills: ["KV cache & prefix packing", "Speculative decoding & batching", "Distributed parallelism & rooflines", "Feature pipelines & SLOs", "Drift & incident debugging"],
	},
	{
		id: "foundations",
		title: "Engineering & ML Foundations",
		shortTitle: "Foundations",
		description: "Shared Python, SQL, probability, optimization, evaluation, neural training loops, and attention fundamentals — skippable if already fluent.",
		skills: ["Complexity & Python DSA", "SQL & data modeling", "Probability & metrics", "Gradient descent & PyTorch", "Experiment design"],
	},
];

export const courses: Course[] = [
	{
		id: "stanford-cme295-2026",
		code: "CME 295",
		title: "Transformers & Large Language Models",
		kind: "course",
		offering: "Autumn 2025 / 2026 public lectures & cheatsheets",
		url: "https://cme295.stanford.edu/",
		accessNotes: "Public lecture playlists on Stanford Online plus slides, illustrated cheatsheets, and exams with solutions.",
		computeNotes: "Conceptual and architectural overview; companion drills run locally on CPU.",
	},
	{
		id: "stanford-cs329a-2026",
		code: "CS 329A",
		title: "Self-Improving AI Agents",
		kind: "course",
		offering: "2026 public lecture playlist",
		url: "https://cs329a.stanford.edu/",
		accessNotes: "Public lecture recordings and syllabus covering test-time compute, verifiers, PRMs, and RL for tool-using agents.",
		computeNotes: "Roadmap exercises use small local verifiers, toy environments, and bounded eval runs.",
	},
	{
		id: "stanford-cs329t-2026",
		code: "CS 329T",
		title: "Trustworthy ML — Building & Evaluating Agentic Systems",
		kind: "course",
		offering: "2026 syllabus & readings",
		url: "https://web.stanford.edu/class/cs329t/",
		accessNotes: "Public syllabus and reading list covering MCP, Goal–Plan–Action alignment, LLM judges, and agent guardrails.",
		computeNotes: "Evaluation and adversarial test harnesses run locally with mocked or user-provided models.",
	},
	{
		id: "stanford-cs224r-2025",
		code: "CS 224R",
		title: "Deep Reinforcement Learning",
		kind: "course",
		offering: "Spring 2025 public lectures",
		url: "https://cs224r.stanford.edu/",
		accessNotes: "Full public lecture playlist on Stanford Online covering policy gradients, Q-learning, offline RL, preference learning, and RL for LLM reasoning.",
		computeNotes: "Small Gym/toy environments and NumPy/PyTorch drills run locally on CPU or single GPU.",
	},
	{
		id: "stanford-cs336-2024",
		code: "CS 336",
		title: "Language Modeling from Scratch",
		kind: "course",
		offering: "Spring 2024–2026 public lectures & GitHub",
		url: "https://cs336.stanford.edu/spring2024/",
		accessNotes: "Public lectures, executable notes, and assignment repositories; roadmap selects bounded exercises from the five-unit course.",
		computeNotes: "Full assignments can require GPUs; roadmap work uses toy models and explicit compute ceilings.",
	},
	{
		id: "stanford-cs229s-2024",
		code: "CS 229S",
		title: "Systems for Machine Learning",
		kind: "course",
		offering: "Fall 2024 public slides",
		url: "https://cs229s.stanford.edu/",
		accessNotes: "Slides are public; systems projects are adapted into smaller independent benchmarks and capacity worksheets.",
		computeNotes: "GPU and multi-node topics are studied through arithmetic, toy implementations, and optional hardware experiments.",
	},
	{
		id: "stanford-cs329s-2022",
		code: "CS 329S",
		title: "Machine Learning Systems Design",
		kind: "course",
		offering: "Winter 2022 public materials",
		url: "https://web.stanford.edu/class/cs329s/",
		accessNotes: "Slides, notes, and assignments are public; lecture recordings require enrollment.",
		computeNotes: "System-design and monitoring deliverables run on local fixtures and synthetic telemetry.",
	},
	{
		id: "stanford-cs312-2026",
		code: "CS 312",
		title: "Deep Learning Alchemy",
		kind: "course",
		offering: "2026 public site & lectures",
		url: "https://cs312.stanford.edu/",
		accessNotes: "Public course site, assignments, and Stanford Online playlist on scaling laws, signal propagation, and loss landscapes.",
		computeNotes: "Empirical diagnostics run on small toy MLPs and tiny Transformers.",
	},
	{
		id: "stanford-cs224v-2025",
		code: "CS 224V",
		title: "Agentic AI & Conversational Assistants",
		kind: "course",
		offering: "Autumn 2025 course site",
		url: "https://cs224v.stanford.edu/",
		accessNotes: "Project-heavy Stanford course on grounded RAG and high-reliability agents; recordings and some homework require Canvas.",
		computeNotes: "Required work uses local corpora, mocks, or user-provided model access.",
	},
	{
		id: "stanford-cs224n-2024",
		code: "CS 224N",
		title: "Natural Language Processing with Deep Learning",
		kind: "course",
		offering: "Winter 2024 public materials",
		url: "https://web.stanford.edu/class/cs224n/",
		accessNotes: "Lecture videos, slides, and notes are public; current assignment access varies by offering.",
		computeNotes: "Use toy tensors and small models; no paid training run is required.",
	},
	{
		id: "stanford-cs276-2019",
		code: "CS 276",
		title: "Information Retrieval and Web Search",
		kind: "course",
		offering: "Spring 2019 public materials",
		url: "https://web.stanford.edu/class/cs276/",
		accessNotes: "Public slides mix course iterations; complementary videos require Stanford access.",
		computeNotes: "Selected indexing and ranking work uses a small local corpus.",
	},
	{
		id: "stanford-cs229-2022",
		code: "CS 229",
		title: "Machine Learning",
		kind: "course",
		offering: "Autumn 2022–2026 public materials",
		url: "https://cs229.stanford.edu/",
		accessNotes: "Comprehensive lecture notes, cheatsheets, and Stanford Online playlists are public.",
		computeNotes: "Foundation exercises use small CPU-friendly datasets.",
	},
	{
		id: "stanford-cs230-2018",
		code: "CS 230",
		title: "Deep Learning",
		kind: "course",
		offering: "Autumn 2018–2025 public materials",
		url: "https://cs230.stanford.edu/",
		accessNotes: "Course notes and public Stanford Online playlists cover architectures and ML project structuring.",
		computeNotes: "Foundation work is designed for CPU or a free notebook runtime.",
	},
	{
		id: "stanford-cs145-2024",
		code: "CS 145",
		title: "Introduction to Databases",
		kind: "course",
		offering: "Fall 2024 public course site",
		url: "https://cs145-fa24.github.io/",
		accessNotes: "Historical public course site covering relational modeling and SQL querying.",
		computeNotes: "All selected SQL exercises run locally with PostgreSQL or SQLite.",
	},
	{
		id: "openai-spinningup",
		code: "Spinning Up",
		title: "OpenAI Spinning Up in Deep RL",
		kind: "guide",
		offering: "Open-access educational guide (maintenance mode)",
		url: "https://spinningup.openai.com/en/latest/",
		accessNotes: "Read the docs, policy-gradient derivations, algorithm taxonomy, and key papers freely; pair with CleanRL for modern PyTorch code.",
		computeNotes: "Concept derivations and toy policy-gradient drills run locally on CPU.",
	},
	{
		id: "cleanrl",
		code: "CleanRL",
		title: "Single-File Deep RL Implementations & 37 PPO Details",
		kind: "codebase",
		offering: "Open-source PyTorch / Gymnasium reference",
		url: "https://github.com/vwxyzjn/cleanrl",
		accessNotes: "Fully open-source single-file implementations plus the companion ICLR blog on PPO implementation details.",
		computeNotes: "Classic control tasks (CartPole, LunarLander) train in minutes on CPU.",
	},
	{
		id: "rlhf-book",
		code: "RLHF Book",
		title: "The RLHF Book (Nathan Lambert)",
		kind: "book",
		offering: "Open online textbook (2025–2026)",
		url: "https://rlhfbook.com/",
		accessNotes: "Free online book covering SFT, reward modeling, PPO, DPO, GRPO, RLVR, and post-training evaluation.",
		computeNotes: "Numerical loss and KL drills run on toy logits with no GPU required.",
	},
	{
		id: "anthropic-agents",
		code: "Anthropic Eng",
		title: "Building Effective Agents & Context Engineering",
		kind: "guide",
		offering: "Anthropic Engineering articles (2024–2026)",
		url: "https://www.anthropic.com/engineering/building-effective-agents",
		accessNotes: "Public engineering essays on workflows vs. agents, ACI tool design, context compaction, multi-agent trade-offs, and agent evals.",
		computeNotes: "Applied directly to local agent harnesses, mock tools, and recorded traces.",
	},
	{
		id: "applied-llms",
		code: "Applied LLMs",
		title: "What We Learned from a Year of Building with LLMs",
		kind: "guide",
		offering: "Practitioner playbook (tactical, operational, strategic)",
		url: "https://applied-llms.org/",
		accessNotes: "Free practitioner handbook on prompting, RAG, evals, LLMops, and production failure modes.",
		computeNotes: "Pairs with local eval fixtures and trace inspection.",
	},
	{
		id: "jax-scaling-book",
		code: "Scaling Book",
		title: "How to Scale Your Model (Google DeepMind)",
		kind: "book",
		offering: "Open online systems handbook",
		url: "https://jax-ml.github.io/scaling-book/",
		accessNotes: "Free technical book covering roofline analysis, accelerator memory, data/tensor/pipeline parallelism, and inference math.",
		computeNotes: "Focuses on first-principles capacity arithmetic and small local topology models.",
	},
];

const foundationModules: RoadmapModule[] = [
	{
		id: "foundation-01-python-and-complexity",
		pillarId: "foundations",
		phase: "foundation",
		level: "foundation",
		effort: "compact",
		title: "Python, arrays, and complexity",
		summary: "Build the language and complexity vocabulary needed to reason about implementations before optimizing them.",
		prerequisiteIds: [],
		resources: [
			{ courseId: "stanford-cs229-2022", selection: "Review the prerequisites and linear-model notation." },
		],
		exercises: [
			{ domain: "note", slug: "python-dsa-toolkit", label: "Python DSA toolkit" },
			{ domain: "note", slug: "asymptotic-analysis", label: "Asymptotic analysis" },
			{ domain: "algorithm", slug: "1-two-sum", label: "Two Sum" },
			{ domain: "algorithm", slug: "217-contains-duplicate", label: "Contains Duplicate" },
		],
		deliverable: "Explain the time and space cost of two hash-table solutions and implement them without reference material.",
		evidence: ["Committed implementations", "Passing local examples", "A short complexity explanation"],
		stretch: ["Compare Python and TypeScript collection semantics on one exercise."],
	},
	{
		id: "foundation-02-data-and-sql",
		pillarId: "foundations",
		phase: "foundation",
		level: "foundation",
		effort: "compact",
		title: "Data modeling and SQL",
		summary: "Treat data shape, cardinality, nulls, and ordering as part of program correctness.",
		prerequisiteIds: ["foundation-01-python-and-complexity"],
		resources: [
			{ courseId: "stanford-cs145-2024", selection: "Relational model, SQL querying, joins, and aggregation." },
		],
		exercises: [
			{ domain: "sql", slug: "customers-without-orders", label: "Customers Without Orders" },
			{ domain: "sql", slug: "monthly-paid-revenue", label: "Monthly Paid Revenue" },
			{ domain: "algorithm", slug: "49-group-anagrams", label: "Group Anagrams" },
		],
		deliverable: "Write two deterministic SQL queries and document their input cardinality and null behavior.",
		evidence: ["Queries run against local fixtures", "Expected rows checked", "Cardinality assumptions recorded"],
		stretch: ["Model the same aggregation with a small Python data pipeline."],
	},
	{
		id: "foundation-03-probability-and-metrics",
		pillarId: "foundations",
		phase: "foundation",
		level: "foundation",
		effort: "compact",
		title: "Probability and classification metrics",
		summary: "Connect uncertainty, conditional probability, and threshold choices to measurable model behavior.",
		prerequisiteIds: ["foundation-01-python-and-complexity"],
		resources: [
			{ courseId: "stanford-cs229-2022", selection: "Probability review and supervised-learning foundations." },
		],
		exercises: [
			{ domain: "ml", slug: "confusion-matrix-and-f1", label: "Confusion Matrix, Precision, Recall, and F1" },
			{ domain: "algorithm", slug: "169-majority-element", label: "Majority Element" },
		],
		deliverable: "Implement binary classification metrics and explain one threshold trade-off for an imbalanced product case.",
		evidence: ["Edge-case examples", "Metric calculations checked by hand", "Written threshold rationale"],
		stretch: ["Add macro and micro averaging for a multiclass example."],
	},
	{
		id: "foundation-04-linear-models",
		pillarId: "foundations",
		phase: "foundation",
		level: "foundation",
		effort: "standard",
		title: "Linear algebra, optimization, and linear models",
		summary: "Follow shapes through a vectorized model and connect the objective to each gradient update.",
		prerequisiteIds: ["foundation-03-probability-and-metrics"],
		resources: [
			{ courseId: "stanford-cs229-2022", selection: "Linear regression, logistic regression, and gradient descent." },
		],
		exercises: [
			{ domain: "note", slug: "ml-logistic-regression", label: "Logistic Regression from Scratch" },
			{ domain: "ml", slug: "logistic-regression-from-scratch", label: "Logistic Regression implementation prompt" },
			{ domain: "algorithm", slug: "238-product-of-array-except-self", label: "Product of Array Except Self" },
		],
		deliverable: "Train a vectorized logistic-regression model and narrate the shape and purpose of every intermediate value.",
		evidence: ["Runnable source", "Loss decreases on a toy dataset", "Shape annotations and failure analysis"],
		stretch: ["Compare direct probability clipping with a stable logits-based loss."],
	},
	{
		id: "foundation-05-evaluation",
		pillarId: "foundations",
		phase: "foundation",
		level: "foundation",
		effort: "compact",
		title: "Evaluation and experiment design",
		summary: "Separate offline model quality, statistical uncertainty, and the product outcome an experiment is meant to change.",
		prerequisiteIds: ["foundation-03-probability-and-metrics", "foundation-04-linear-models"],
		resources: [
			{ courseId: "stanford-cs229-2022", selection: "Bias, variance, error analysis, and evaluation strategy." },
		],
		exercises: [
			{ domain: "note", slug: "recommendation-system/metrics", label: "Recommendation metrics" },
			{ domain: "note", slug: "recommendation-system/aa-testing", label: "A/A testing" },
			{ domain: "note", slug: "recommendation-system/ab-testing", label: "A/B testing" },
			{ domain: "ml", slug: "confusion-matrix-and-f1", label: "Classification metrics review" },
		],
		deliverable: "Write an evaluation plan that links one offline metric, one guardrail, and one product outcome.",
		evidence: ["Evaluation table with baselines", "Named error slices", "Experiment assumptions and stopping rule"],
		stretch: ["Simulate how metric variance changes with sample size."],
	},
	{
		id: "foundation-06-neural-networks",
		pillarId: "foundations",
		phase: "foundation",
		level: "foundation",
		effort: "standard",
		title: "Neural networks and training loops",
		summary: "Understand the mechanics of forward passes, gradients, optimization, validation, and reproducible training.",
		prerequisiteIds: ["foundation-04-linear-models", "foundation-05-evaluation"],
		resources: [
			{ courseId: "stanford-cs230-2018", selection: "Neural-network foundations, optimization, and practical training advice." },
		],
		exercises: [
			{ domain: "ml", slug: "pytorch-training-loop", label: "PyTorch Training Loop" },
			{ domain: "algorithm", slug: "53-maximum-subarray", label: "Maximum Subarray" },
		],
		deliverable: "Run a minimal train/validation loop and diagnose one intentional failure such as missing gradient reset.",
		evidence: ["Reproducible command", "Training and validation curves", "Failure diagnosis"],
		stretch: ["Add checkpointing and resume one interrupted run."],
	},
	{
		id: "foundation-07-attention",
		pillarId: "foundations",
		phase: "foundation",
		level: "foundation",
		effort: "standard",
		title: "Sequence models and attention",
		summary: "Build attention from tensor operations and explain masking, scaling, and the path from tokens to contextual representations.",
		prerequisiteIds: ["foundation-06-neural-networks"],
		resources: [
			{ courseId: "stanford-cs224n-2024", selection: "Word vectors, neural sequence models, and transformers." },
		],
		exercises: [
			{ domain: "ml", slug: "scaled-dot-product-attention", label: "Scaled Dot-Product Attention" },
			{ domain: "algorithm", slug: "567-permutation-in-string", label: "Permutation in String" },
		],
		deliverable: "Implement single-head attention with a mask and explain the shape of scores, weights, and outputs.",
		evidence: ["Shape tests", "Masking example", "Numerical-stability note"],
		stretch: ["Extend the implementation to multiple heads on toy tensors."],
	},
	{
		id: "foundation-08-systems-baseline",
		pillarId: "foundations",
		phase: "foundation",
		level: "foundation",
		effort: "compact",
		title: "From model to production system",
		summary: "Frame an ML feature as a system with data contracts, latency goals, failure modes, monitoring, and feedback.",
		prerequisiteIds: [
			"foundation-02-data-and-sql",
			"foundation-05-evaluation",
			"foundation-07-attention",
		],
		resources: [
			{ courseId: "stanford-cs230-2018", selection: "Error analysis and structuring ML projects." },
			{ courseId: "stanford-cs329s-2022", selection: "Framing ML systems around objectives, data, and latency constraints." },
		],
		exercises: [
			{ domain: "system-design", slug: "sd-real-time-ml-inference", label: "Real-Time ML Inference Platform" },
			{ domain: "sql", slug: "latest-event-per-device", label: "Latest Event Per Device" },
			{ domain: "algorithm", slug: "155-min-stack", label: "Min Stack" },
		],
		deliverable: "Produce a small inference-system design with explicit quality, latency, availability, and cost constraints.",
		evidence: ["Architecture diagram", "Capacity estimate", "Failure and rollback table"],
		stretch: ["Prototype one health check or fallback path locally."],
	},
];

export const modules: RoadmapModule[] = [...foundationModules, ...specializationModules];

const foundationIds = foundationModules.map((module) => module.id);

export const tracks: RoadmapTrack[] = [
	{
		id: "all-rounder",
		title: "All-Rounder AI Engineer (80/20)",
		shortTitle: "All-Rounder",
		description: "π-shaped cross-pillar sequence: modern LLM internals, production agent harnesses & evals, RL/self-improving loops, and inference systems.",
		audience: "Best default for experienced ML/SWE generalists who want breadth across all four frontier pillars without taking six full courses.",
		targetRoles: ["Staff Applied AI", "Generalist AI Engineer", "AI Tech Lead"],
		foundationIds,
		...trackSchedules["all-rounder"],
	},
	{
		id: "applied-ai",
		title: "Applied AI & Agent Systems",
		shortTitle: "Applied AI",
		description: "Build grounded retrieval, reliable tool harnesses, context engineering, trajectory evals, and security boundaries for production agents.",
		audience: "For engineers shipping evaluated RAG, coding/workflow agents, and AI-native products.",
		targetRoles: ["Applied AI Engineer", "AI Agent Engineer", "Forward Deployed AI"],
		foundationIds,
		...trackSchedules["applied-ai"],
	},
	{
		id: "model-post-training",
		title: "Model, RL & Post-Training",
		shortTitle: "RL & Post-Training",
		description: "Study Transformer internals from scratch alongside deep RL, PPO, preference optimization (RLHF/DPO), verifiers, and test-time compute.",
		audience: "For engineers moving closer to models, post-training loops, and self-improving reasoning agents.",
		targetRoles: ["Post-Training Engineer", "RL / Reasoning Engineer", "Research Engineer"],
		foundationIds,
		...trackSchedules["model-post-training"],
	},
	{
		id: "ml-infrastructure",
		title: "ML & Inference Systems",
		shortTitle: "ML Systems",
		description: "Master KV-cache memory, batching, roofline performance, distributed parallelism, feature pipelines, and production drift monitoring.",
		audience: "For engineers focused on AI infrastructure, serving latency/cost, and reliable ML platforms.",
		targetRoles: ["ML Systems Engineer", "AI Infra / Inference", "Staff MLE"],
		foundationIds,
		...trackSchedules["ml-infrastructure"],
	},
];

export function exerciseHref(reference: Pick<ExerciseReference, "domain" | "slug">): string {
	switch (reference.domain) {
		case "algorithm":
			return `/algorithms/${reference.slug}/`;
		case "ml":
			return `/machine-learning/${reference.slug}/`;
		case "sql":
			return `/sql/${reference.slug}/`;
		case "note":
		case "system-design":
			return `/notes/${reference.slug}/`;
	}
}

export function moduleHref(moduleId: string): string | undefined {
	for (const track of tracks) {
		const scheduled = modulesForTrack(track);
		if (scheduled.some((module) => module.id === moduleId)) {
			return `/roadmap/${track.id}/#${moduleId}`;
		}
	}
	return undefined;
}

export function noteCourseId(note: { courseId?: string; moduleId?: string }): string | undefined {
	if (note.courseId) return note.courseId;
	if (!note.moduleId) return undefined;
	return modules.find((module) => module.id === note.moduleId)?.resources[0]?.courseId;
}

export function modulesForTrack(track: RoadmapTrack): RoadmapModule[] {
	const byId = new Map(modules.map((module) => [module.id, module]));
	return [...track.foundationIds, ...track.coreIds, ...track.capstoneIds]
		.map((id) => byId.get(id))
		.filter((module): module is RoadmapModule => module !== undefined);
}

export function coreAndCapstoneForTrack(track: RoadmapTrack): RoadmapModule[] {
	const byId = new Map(modules.map((module) => [module.id, module]));
	return [...track.coreIds, ...track.capstoneIds]
		.map((id) => byId.get(id))
		.filter((module): module is RoadmapModule => module !== undefined);
}

export function validateRoadmap(catalog?: ReferenceCatalog): string[] {
	const issues: string[] = [];
	const pillarIds = new Set(pillars.map((pillar) => pillar.id));
	const courseIds = new Set(courses.map((course) => course.id));
	const moduleById = new Map(modules.map((module) => [module.id, module]));

	if (pillarIds.size !== pillars.length) issues.push("Pillar IDs must be unique.");
	if (courseIds.size !== courses.length) issues.push("Source IDs must be unique.");
	if (moduleById.size !== modules.length) issues.push("Module IDs must be unique.");
	if (new Set(tracks.map((track) => track.id)).size !== tracks.length) issues.push("Track IDs must be unique.");

	for (const module of modules) {
		if (module.pillarId !== undefined && !pillarIds.has(module.pillarId)) {
			issues.push(`${module.id} has unknown pillar ${module.pillarId}.`);
		}
		if (module.phase !== "capstone" && module.pillarId === undefined) {
			issues.push(`${module.id} must declare a pillarId.`);
		}
		if (module.resources.length === 0) issues.push(`${module.id} is missing learning sources.`);
		if (module.exercises.length === 0) issues.push(`${module.id} is missing linked practice.`);
		if (!module.deliverable.trim()) issues.push(`${module.id} is missing a deliverable.`);
		if (module.evidence.length === 0) issues.push(`${module.id} is missing completion evidence.`);

		for (const prerequisiteId of module.prerequisiteIds) {
			if (!moduleById.has(prerequisiteId)) {
				issues.push(`${module.id} has unknown prerequisite ${prerequisiteId}.`);
			}
		}
		for (const resource of module.resources) {
			if (!courseIds.has(resource.courseId)) {
				issues.push(`${module.id} has unknown source ${resource.courseId}.`);
			}
		}
		if (catalog) {
			for (const exercise of module.exercises) {
				if (!catalog[exercise.domain].has(exercise.slug)) {
					issues.push(`${module.id} has unknown ${exercise.domain} reference ${exercise.slug}.`);
				}
			}
		}
	}

	for (const track of tracks) {
		const scheduledIds = [...track.foundationIds, ...track.coreIds, ...track.capstoneIds];
		if (new Set(scheduledIds).size !== scheduledIds.length) {
			issues.push(`${track.id} schedules a module more than once.`);
		}
		if (track.foundationIds.length === 0) issues.push(`${track.id} must include foundation modules.`);
		if (track.coreIds.length === 0) issues.push(`${track.id} must schedule core modules.`);
		if (track.capstoneIds.length === 0) issues.push(`${track.id} must schedule capstone modules.`);

		const orderIndex = new Map(scheduledIds.map((id, index) => [id, index]));
		for (const [expectedPhase, ids] of [
			["foundation", track.foundationIds],
			["core", track.coreIds],
			["capstone", track.capstoneIds],
		] as const) {
			for (const id of ids) {
				const module = moduleById.get(id);
				if (!module) {
					issues.push(`${track.id} has unknown module ${id}.`);
					continue;
				}
				if (module.phase !== expectedPhase) {
					issues.push(`${track.id} schedules ${id} as ${expectedPhase}, but it is ${module.phase}.`);
				}
				const modulePos = orderIndex.get(id) ?? -1;
				for (const prerequisiteId of module.prerequisiteIds) {
					const prereqPos = orderIndex.get(prerequisiteId);
					if (prereqPos === undefined) {
						issues.push(`${track.id} schedules ${id} without its prerequisite ${prerequisiteId}.`);
					} else if (prereqPos >= modulePos) {
						issues.push(`${track.id} schedules ${id} before its prerequisite ${prerequisiteId}.`);
					}
				}
			}
		}
	}

	return issues;
}
