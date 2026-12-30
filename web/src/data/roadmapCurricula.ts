import type {
	CourseSelection,
	ExerciseReference,
	ModuleEffort,
	ModuleLevel,
	PillarId,
	RoadmapModule,
	RoadmapPhase,
	TrackId,
} from "./roadmap.ts";

const ml = (slug: string, label: string): ExerciseReference => ({ domain: "ml", slug, label });
const note = (slug: string, label: string): ExerciseReference => ({ domain: "note", slug, label });
const sql = (slug: string, label: string): ExerciseReference => ({ domain: "sql", slug, label });
const algorithm = (slug: string, label: string): ExerciseReference => ({ domain: "algorithm", slug, label });
const systemDesign = (slug: string, label: string): ExerciseReference => ({
	domain: "system-design",
	slug,
	label,
});

interface ModuleSpec {
	id: string;
	pillarId?: PillarId;
	phase: Exclude<RoadmapPhase, "foundation">;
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

function makeModule(spec: ModuleSpec): RoadmapModule {
	return {
		...spec,
		evidence: [
			...spec.evidence,
			"Reproducible command and versioned source",
		],
	};
}

export const specializationModules: RoadmapModule[] = [
	// -------------------------------------------------------------------------
	// Pillar 1: Applied AI & Agent Systems
	// -------------------------------------------------------------------------
	makeModule({
		id: "applied-retrieval-and-ranking",
		pillarId: "applied-ai-agents",
		phase: "core",
		level: "core",
		effort: "standard",
		title: "Hybrid retrieval & ranking evaluation",
		summary: "Combine sparse lexical baselines (BM25) with dense embeddings and evaluate retrieval systematically with ranked metrics instead of anecdotes.",
		prerequisiteIds: ["foundation-05-evaluation", "foundation-07-attention"],
		resources: [
			{ courseId: "stanford-cs276-2019", selection: "Inverted indices, BM25 lexical scoring, and Precision@k / MRR / NDCG evaluation." },
			{ courseId: "stanford-cs224n-2024", selection: "Dense vector representations and semantic similarity." },
		],
		exercises: [
			ml("095-build-an-inverted-index", "Build an Inverted Index"),
			ml("098-bm25-term-score", "BM25 Term Score"),
			ml("018-pairwise-cosine-similarity", "Pairwise Cosine Similarity"),
			ml("019-precision-at-k", "Precision at K"),
			ml("020-mean-reciprocal-rank", "Mean Reciprocal Rank"),
			ml("101-normalized-dcg", "Normalized DCG"),
		],
		deliverable: "Build a hybrid BM25 + dense retriever over a small local corpus and report Precision@k, MRR, and NDCG across failure slices.",
		evidence: ["Versioned query set with graded relevance", "Side-by-side lexical vs. dense failure analysis"],
		stretch: ["Add reciprocal rank fusion or a second-stage reranker and measure whether NDCG improves."],
	}),
	makeModule({
		id: "applied-rag-and-grounding",
		pillarId: "applied-ai-agents",
		phase: "core",
		level: "core",
		effort: "compact",
		title: "Grounded RAG & citation pipelines",
		summary: "Compose retrieval, context selection, abstention rules, and source citations with inspectable boundaries between search and generation.",
		prerequisiteIds: ["applied-retrieval-and-ranking"],
		resources: [
			{ courseId: "stanford-cs224v-2025", selection: "Grounded RAG without hallucination and structured + unstructured querying." },
			{ courseId: "applied-llms", selection: "Tactical RAG lessons: chunking, query rewriting, and closing feedback loops." },
		],
		exercises: [
			ml("097-rank-by-dot-product", "Rank by Dot Product"),
			ml("099-average-precision", "Average Precision"),
			ml("025-masked-softmax", "Masked Softmax"),
		],
		deliverable: "Implement a local RAG pipeline that outputs grounded answers, chunk citations, and explicit abstention when evidence is missing.",
		evidence: ["Regression suite covering supported, unsupported, and conflicting sources"],
		stretch: ["Add contextual chunk headers and compare retrieval recall against raw chunking."],
	}),
	makeModule({
		id: "applied-agent-harnesses",
		pillarId: "applied-ai-agents",
		phase: "core",
		level: "frontier",
		effort: "standard",
		title: "Agent harnesses, tools & context engineering",
		summary: "Decide between deterministic workflows and autonomous loops, design clean Agent-Computer Interfaces (MCP/tools), and keep context windows high-signal and cache-friendly.",
		prerequisiteIds: ["foundation-08-systems-baseline"],
		resources: [
			{ courseId: "anthropic-agents", selection: "Workflows vs. agents, ACI tool design, context compaction, and multi-agent trade-offs." },
			{ courseId: "stanford-cs329t-2026", selection: "Model Context Protocol (MCP) and Goal–Plan–Action alignment." },
			{ courseId: "stanford-cs224v-2025", selection: "Long-horizon research and task-agent orchestration." },
		],
		exercises: [
			ml("142-pack-a-context-prefix", "Pack a Context Prefix"),
			ml("005-greedy-decoding", "Greedy Decoding"),
			ml("029-top-k-sampling-distribution", "Top-K Sampling Distribution"),
			ml("091-top-p-distribution", "Top-P Distribution"),
		],
		deliverable: "Build a minimal framework-free tool-calling agent loop with typed schemas, bounded retries, context compaction, and stable prompt prefixes.",
		evidence: ["Recorded traces for success, malformed arguments, tool failure, and loop termination"],
		stretch: ["Compare single-agent vs. orchestrator-worker context isolation on a multi-step research task."],
	}),
	makeModule({
		id: "applied-agent-evals",
		pillarId: "applied-ai-agents",
		phase: "core",
		level: "frontier",
		effort: "standard",
		title: "Agent evaluation & error analysis",
		summary: "Replace vibes-based iteration with trace inspection, trajectory grading, calibrated LLM judges, and metric trees tying offline checks to product outcomes.",
		prerequisiteIds: ["foundation-05-evaluation", "applied-agent-harnesses"],
		resources: [
			{ courseId: "stanford-cs329t-2026", selection: "Systematic agent evaluation: Goal–Plan–Action alignment and LLM-as-a-Judge." },
			{ courseId: "applied-llms", selection: "Operational evals, error analysis, and data flywheels." },
			{ courseId: "stanford-cs329s-2022", selection: "Connecting offline model metrics to business outcomes and counter-metrics." },
		],
		exercises: [
			ml("087-bleu-1-score", "BLEU-1 Score"),
			ml("093-sequence-log-probability", "Sequence Log Probability"),
			note("recommendation-system/metrics", "Evaluation Metrics"),
			note("recommendation-system/ab-testing", "A/B Testing"),
		],
		deliverable: "Build an evaluation harness that grades task completion, tool selection, citation faithfulness, latency, and token cost per trace.",
		evidence: ["Versioned golden cases with error taxonomy", "Calibrated judge agreement against human labels"],
		stretch: ["Add regression gating that blocks prompt or tool changes when critical failure slices regress."],
	}),
	makeModule({
		id: "applied-agent-security-reliability",
		pillarId: "applied-ai-agents",
		phase: "core",
		level: "core",
		effort: "compact",
		title: "Agent security, guardrails & cost budgets",
		summary: "Enforce trust boundaries against prompt injection and unsafe tool calls while bounding retries, latency, fairness gaps, and spend.",
		prerequisiteIds: ["applied-agent-evals"],
		resources: [
			{ courseId: "stanford-cs329t-2026", selection: "Adversarial security, prompt injection, and runtime guardrails for deployed agents." },
			{ courseId: "stanford-cs329s-2022", selection: "Fairness, privacy, reliability, and deployment trade-offs." },
		],
		exercises: [
			ml("154-demographic-parity-gap", "Demographic Parity Gap"),
			ml("156-equal-opportunity-gap", "Equal Opportunity Gap"),
			ml("163-k-anonymity-group-size", "K-Anonymity Group Size"),
		],
		deliverable: "Write and test an agent threat model covering indirect prompt injection, PII redaction, permission gating, and hard token/cost ceilings.",
		evidence: ["Adversarial test suite with pass/fail traces", "Residual risk and fallback table"],
		stretch: ["Implement a quality-aware fallback between fast and frontier model tiers."],
	}),

	// -------------------------------------------------------------------------
	// Pillar 2: RL, Post-Training & Self-Improving Agents
	// -------------------------------------------------------------------------
	makeModule({
		id: "rl-mdp-and-value-methods",
		pillarId: "rl-post-training",
		phase: "core",
		level: "core",
		effort: "standard",
		title: "MDPs, returns & value-based RL",
		summary: "Build clean mathematical intuition for trajectories, discounted returns, Bellman backups, TD learning, Q-learning, and exploration.",
		prerequisiteIds: ["foundation-06-neural-networks"],
		resources: [
			{ courseId: "openai-spinningup", selection: "Intro to RL Parts 1–2: key concepts, value functions, and algorithm taxonomy." },
			{ courseId: "stanford-cs224r-2025", selection: "Imitation learning, Q-learning, and value-function foundations." },
		],
		exercises: [
			ml("125-discounted-returns-to-go", "Discounted Returns-to-Go"),
			ml("128-bellman-expected-value", "Bellman Expected Value"),
			ml("129-td-zero-value-update", "TD(0) Value Update"),
			ml("130-q-learning-update", "Q-Learning Update"),
		],
		deliverable: "Implement tabular TD(0) and Q-learning on a small stochastic gridworld and diagnose why value estimates diverge under bad exploration.",
		evidence: ["Verified Bellman backup and TD update tests", "Learning curves comparing exploration schedules"],
		stretch: ["Compare on-policy SARSA against off-policy Q-learning on a cliff-walking environment."],
	}),
	makeModule({
		id: "rl-policy-gradients-and-ppo",
		pillarId: "rl-post-training",
		phase: "core",
		level: "core",
		effort: "deep",
		title: "Policy gradients, advantages & PPO",
		summary: "Derive the policy-gradient theorem, understand variance reduction via reward-to-go and GAE, and master the implementation details that make PPO converge.",
		prerequisiteIds: ["rl-mdp-and-value-methods"],
		resources: [
			{ courseId: "openai-spinningup", selection: "Intro to RL Part 3 (Policy Optimization), VPG, TRPO, and PPO derivations." },
			{ courseId: "cleanrl", selection: "Single-file ppo.py and The 37 Implementation Details of PPO." },
			{ courseId: "stanford-cs224r-2025", selection: "Policy gradients, actor-critic methods, and variance reduction." },
		],
		exercises: [
			ml("131-advantages-from-returns", "Advantages from Returns"),
			ml("132-reinforce-policy-loss", "REINFORCE Policy Loss"),
			ml("133-ppo-clipped-objective", "PPO Clipped Objective"),
			ml("161-l2-gradient-clipping", "L2 Gradient Clipping"),
		],
		deliverable: "Implement REINFORCE with baseline and clipped PPO from scratch on a classic control environment, logging KL divergence and clip fraction.",
		evidence: ["Numerical gradient / ratio-clipping unit tests", "Ablation showing impact of advantage normalization or value clipping"],
		stretch: ["Add GAE(lambda) and compare return variance against Monte Carlo returns-to-go."],
	}),
	makeModule({
		id: "rl-preference-and-rlhf",
		pillarId: "rl-post-training",
		phase: "core",
		level: "frontier",
		effort: "deep",
		title: "Post-training: SFT, RLHF & DPO",
		summary: "Connect preference datasets, Bradley-Terry reward modeling, KL-regularized policy optimization, and direct preference objectives (DPO) with their real failure modes.",
		prerequisiteIds: ["rl-policy-gradients-and-ppo"],
		resources: [
			{ courseId: "rlhf-book", selection: "SFT, preference data, reward modeling, PPO for LLMs, DPO, and reward over-optimization." },
			{ courseId: "stanford-cs336-2024", selection: "Alignment by supervised fine-tuning and preference optimization." },
			{ courseId: "stanford-cs224r-2025", selection: "Preference-based RL and offline alignment." },
		],
		exercises: [
			ml("093-sequence-log-probability", "Sequence Log Probability"),
			ml("135-diagonal-gaussian-kl", "Diagonal Gaussian KL"),
			ml("077-cross-entropy-from-logits", "Cross-Entropy from Logits"),
		],
		deliverable: "Implement pairwise Bradley-Terry reward loss and DPO loss on toy sequence log-probs, and document reward-hacking failure modes.",
		evidence: ["Unit tests verifying margin, beta scaling, and reference-model KL behavior", "Preference-data quality checklist"],
		stretch: ["Compare reference-free preference loss variants against standard DPO on synthetic pairs."],
	}),
	makeModule({
		id: "rl-verifiers-and-self-improvement",
		pillarId: "rl-post-training",
		phase: "core",
		level: "frontier",
		effort: "standard",
		title: "Verifiers, test-time compute & self-improving agents",
		summary: "Close the loop between agent trajectories and model improvement using verifiable rewards (RLVR / GRPO), process reward models, search, and multi-turn RL.",
		prerequisiteIds: ["rl-policy-gradients-and-ppo"],
		resources: [
			{ courseId: "stanford-cs329a-2026", selection: "Test-time compute scaling, verifiers/PRMs, RL for reasoning and tool use, and self-improving loops." },
			{ courseId: "rlhf-book", selection: "GRPO, RL with verifiable rewards (RLVR), and reasoning post-training." },
			{ courseId: "stanford-cs224r-2025", selection: "RL for LLM reasoning and multi-step decision making." },
		],
		exercises: [
			ml("126-epsilon-greedy-action", "Epsilon-Greedy Action"),
			ml("127-upper-confidence-bound-scores", "Upper Confidence Bound Scores"),
			ml("030-beam-search", "Beam Search"),
		],
		deliverable: "Implement best-of-N and verifier-guided search over a coding or math toy benchmark and measure pass@1 vs. compute budget.",
		evidence: ["Verifier precision/recall audit on failure cases", "Accuracy-vs-compute curve across sampling budgets"],
		stretch: ["Compute group-relative advantages (GRPO-style) over sampled rollouts from a verifiable task."],
	}),

	// -------------------------------------------------------------------------
	// Pillar 3: LLM Internals & Modeling
	// -------------------------------------------------------------------------
	makeModule({
		id: "llm-modern-architecture-map",
		pillarId: "llm-internals",
		phase: "core",
		level: "core",
		effort: "compact",
		title: "Modern LLM architecture & post-training map",
		summary: "Build a crisp, end-to-end mental map of modern Transformer variants (RoPE, GQA/MQA, RMSNorm, SwiGLU, MoE), long-context scaling, quantization, and post-training.",
		prerequisiteIds: ["foundation-07-attention"],
		resources: [
			{ courseId: "stanford-cme295-2026", selection: "Complete architecture, attention variants, MoE, quantization, and RL/reasoning cheatsheets." },
			{ courseId: "stanford-cs224n-2024", selection: "Transformer architectures, pretraining, and post-training foundations." },
		],
		exercises: [
			ml("079-encode-tokens", "Encode Tokens"),
			ml("088-sinusoidal-position-encoding", "Sinusoidal Position Encoding"),
			ml("089-rms-normalization", "RMS Normalization"),
			ml("090-split-attention-heads", "Split Attention Heads"),
		],
		deliverable: "Write a concise architecture breakdown tracing tensor shapes, parameter counts, and FLOPs through one modern decoder block.",
		evidence: ["Verified shape and parameter-count math", "Written trade-off summary for MHA vs. GQA vs. MoE"],
		stretch: ["Compare pre-norm RMSNorm vs. post-norm LayerNorm gradient flow on a toy stack."],
	}),
	makeModule({
		id: "llm-transformer-from-scratch",
		pillarId: "llm-internals",
		phase: "core",
		level: "core",
		effort: "deep",
		title: "Transformer & decoding from scratch",
		summary: "Implement the core building blocks of an autoregressive language model — tokenization, causal multi-head attention, sampling controls, and likelihood evaluation.",
		prerequisiteIds: ["llm-modern-architecture-map"],
		resources: [
			{ courseId: "stanford-cs336-2024", selection: "BPE tokenization, Transformer implementation, and resource accounting." },
			{ courseId: "stanford-cme295-2026", selection: "Decoding strategies, perplexity, and evaluation metrics." },
		],
		exercises: [
			ml("011-scaled-attention-weights", "Scaled Attention Weights"),
			ml("026-causal-attention-mask", "Causal Attention Mask"),
			ml("027-single-head-attention", "Single-Head Attention"),
			ml("086-sequence-perplexity", "Sequence Perplexity"),
			ml("092-repetition-penalty", "Repetition Penalty"),
		],
		deliverable: "Implement a tiny causal Transformer forward pass and seeded sampler in PyTorch/NumPy and verify that suffix edits leave outputs at earlier positions invariant.",
		evidence: ["Masking and shape unit tests", "Perplexity check against an explicit uniform baseline"],
		stretch: ["Train a tiny BPE tokenizer and compare token fertility on code vs. English prose."],
	}),
	makeModule({
		id: "llm-training-stability-and-scaling",
		pillarId: "llm-internals",
		phase: "core",
		level: "frontier",
		effort: "deep",
		title: "Optimization, scaling laws & DL alchemy",
		summary: "Understand AdamW state, warmup/cosine schedules, gradient checks, loss spikes, hyperparameter transfer, and compute-optimal scaling laws.",
		prerequisiteIds: ["llm-transformer-from-scratch"],
		resources: [
			{ courseId: "stanford-cs336-2024", selection: "Optimizer memory, scaling laws, training budgets, and data curation." },
			{ courseId: "stanford-cs312-2026", selection: "Scaling laws, signal propagation, hyperparameter invariants, and loss landscapes." },
		],
		exercises: [
			ml("248-momentum-optimizer-step", "Momentum Optimizer Step"),
			ml("249-adam-optimizer-step", "Adam Optimizer Step"),
			ml("250-cosine-learning-rate-schedule", "Cosine Learning-Rate Schedule"),
			ml("246-gradient-check-relative-errors", "Gradient Check Relative Errors"),
		],
		deliverable: "Run a controlled small-scale learning-rate and schedule ablation with checkpoint resume and numerical gradient checks.",
		evidence: ["Continuous-vs-resumed parameter equivalence", "Logged failure/spike diagnosis under aggressive LR"],
		stretch: ["Fit a tiny power-law curve across three toy model widths under fixed token budgets."],
	}),

	// -------------------------------------------------------------------------
	// Pillar 4: ML & Inference Systems
	// -------------------------------------------------------------------------
	makeModule({
		id: "sys-inference-and-kv-cache",
		pillarId: "ml-systems",
		phase: "core",
		level: "core",
		effort: "standard",
		title: "Inference memory, KV cache & batching",
		summary: "Account for weights, activations, and KV-cache growth across prefill and decode, and quantify how padding waste, prefix caching, and speculative decoding drive latency.",
		prerequisiteIds: ["foundation-08-systems-baseline"],
		resources: [
			{ courseId: "stanford-cs229s-2024", selection: "Transformer inference, KV caching, speculative decoding, and performance arithmetic." },
			{ courseId: "jax-scaling-book", selection: "Inference arithmetic: prefill vs. decode bottlenecks and KV-cache sizing." },
		],
		exercises: [
			ml("094-append-to-a-kv-cache", "Append to a KV Cache"),
			ml("142-pack-a-context-prefix", "Pack a Context Prefix"),
			ml("143-padded-batch-token-waste", "Padded Batch Token Waste"),
			ml("149-inference-cache-hit-rate", "Inference Cache Hit Rate"),
			ml("150-inference-throughput", "Inference Throughput"),
		],
		deliverable: "Implement a toy KV cache + capacity calculator estimating memory, arithmetic intensity, and max batch size by dtype and context length.",
		evidence: ["KV-cache equivalence test against uncached decoding", "Capacity worksheet checked across 3 context lengths"],
		stretch: ["Simulate length-bucketed batching and measure padding-token savings."],
	}),
	makeModule({
		id: "sys-distributed-and-kernels",
		pillarId: "ml-systems",
		phase: "core",
		level: "frontier",
		effort: "deep",
		title: "Rooflines, parallelism & kernel performance",
		summary: "Distinguish compute-bound from memory-bound workloads, model communication costs across DP/TP/PP/FSDP, and benchmark simple numerical kernels rigorously.",
		prerequisiteIds: ["sys-inference-and-kv-cache"],
		resources: [
			{ courseId: "jax-scaling-book", selection: "Roofline model, accelerator hierarchy, and data / tensor / pipeline parallelism." },
			{ courseId: "stanford-cs336-2024", selection: "GPUs, kernels, Triton, and memory hierarchy." },
			{ courseId: "stanford-cs229s-2024", selection: "Multi-node topologies, communication collectives, and failure domains." },
		],
		exercises: [
			ml("146-mini-batch-ranges", "Mini-Batch Ranges"),
			ml("166-graph-bfs-distances", "Graph BFS Distances"),
			ml("168-symmetric-normalized-adjacency", "Symmetric Normalized Adjacency"),
		],
		deliverable: "Build a roofline & communication-volume estimator comparing DP, FSDP, and TP for a target model and cluster topology.",
		evidence: ["Worked arithmetic-intensity calculations", "Topology diagram naming bottlenecks and failure domains"],
		stretch: ["Benchmark a fused vs. unfused elementwise or attention kernel on local hardware."],
	}),
	makeModule({
		id: "sys-production-ml-and-drift",
		pillarId: "ml-systems",
		phase: "core",
		level: "core",
		effort: "standard",
		title: "Production ML pipelines, monitoring & drift",
		summary: "Design feature contracts, canary rollouts, actionable SLO alerts, and diagnostics that separate pipeline bugs from data drift and model regressions.",
		prerequisiteIds: ["foundation-08-systems-baseline"],
		resources: [
			{ courseId: "stanford-cs329s-2022", selection: "Data engineering, continual monitoring, distribution shifts, and deployment architecture." },
			{ courseId: "applied-llms", selection: "Operational telemetry, versioning, and production feedback loops." },
		],
		exercises: [
			ml("144-feature-schema-diff", "Feature Schema Diff"),
			ml("148-deterministic-canary-route", "Deterministic Canary Route"),
			ml("151-rolling-window-means", "Rolling Window Means"),
			ml("153-population-stability-index", "Population Stability Index"),
			ml("159-permutation-importance-drops", "Permutation Importance Drops"),
		],
		deliverable: "Build a drift and service-health diagnostic suite that distinguishes schema breakage, covariate shift, and model quality regressions.",
		evidence: ["Synthetic incident fixtures triggering expected alerts and non-alerts", "Canary rollback checklist"],
		stretch: ["Add shadow-mode output diffing between two model versions."],
	}),

	// -------------------------------------------------------------------------
	// Capstones & Interview Evidence
	// -------------------------------------------------------------------------
	makeModule({
		id: "capstone-agent-system",
		pillarId: "applied-ai-agents",
		phase: "capstone",
		level: "frontier",
		effort: "deep",
		title: "Capstone: Evaluated agent system",
		summary: "Scope, build, evaluate, and harden one grounded tool-using or verifier-guided agent with frozen eval cases, error slices, and explicit latency/cost budgets.",
		prerequisiteIds: ["applied-agent-evals"],
		resources: [
			{ courseId: "anthropic-agents", selection: "End-to-end agent architecture, context engineering, and eval discipline." },
			{ courseId: "stanford-cs329a-2026", selection: "Feedback loops and verifiable evaluation for multi-step agents." },
			{ courseId: "stanford-cs329s-2022", selection: "Iterative system improvement and stakeholder framing." },
		],
		exercises: [
			note("recommendation-system/online-experiment-lifecycle", "Online Experiment Lifecycle"),
			systemDesign("sd-real-time-ml-inference", "Real-Time ML Inference Platform"),
			sql("latest-event-per-device", "Latest Event Per Device"),
		],
		deliverable: "Ship a vertical-slice agent with versioned eval suite, fix its top failure slice, and publish before-and-after metrics.",
		evidence: ["Frozen eval report with quality, latency, and cost slices", "Trace-backed post-mortem of one fixed failure mode"],
		stretch: ["Add a verifier or self-correction loop and measure whether it beats a simpler single-pass baseline."],
	}),
	makeModule({
		id: "capstone-post-training-experiment",
		pillarId: "rl-post-training",
		phase: "capstone",
		level: "frontier",
		effort: "deep",
		title: "Capstone: Controlled RL / post-training ablation",
		summary: "Design a bounded small-model or RL experiment with fixed seeds, hard compute ceiling, ablations, and subgroup/OOD evaluation — preserving failed runs as evidence.",
		prerequisiteIds: ["rl-verifiers-and-self-improvement"],
		resources: [
			{ courseId: "stanford-cs336-2024", selection: "Controlled experimentation, scaling budgets, and model evaluation." },
			{ courseId: "rlhf-book", selection: "Post-training evaluation, over-optimization checks, and reporting." },
		],
		exercises: [
			note("ml-logistic-regression", "Reproducible Model Baseline"),
			note("recommendation-system/aa-testing", "A/A Testing"),
			algorithm("912-sort-an-array", "Sort an Array"),
		],
		deliverable: "Publish a model/experiment card comparing a baseline against one controlled RL or preference-tuning ablation under a fixed compute cap.",
		evidence: ["Seeded learning curves, configs, and measured compute", "Failure-slice analysis and documented negative results"],
		stretch: ["Repeat the highest-variance condition across three seeds and report dispersion."],
	}),
	makeModule({
		id: "capstone-serving-optimization",
		pillarId: "ml-systems",
		phase: "capstone",
		level: "frontier",
		effort: "deep",
		title: "Capstone: Measured serving & platform optimization",
		summary: "Profile a realistic workload under concurrency, locate the dominant bottleneck, ship one optimization with rollback safety, and verify SLOs under load.",
		prerequisiteIds: ["sys-inference-and-kv-cache", "sys-production-ml-and-drift"],
		resources: [
			{ courseId: "stanford-cs229s-2024", selection: "High-performance serving, load testing, and inference optimization." },
			{ courseId: "stanford-cs329s-2022", selection: "Production SLOs, backpressure, and operational trade-offs." },
		],
		exercises: [
			systemDesign("sd-real-time-ml-inference", "Real-Time ML Inference Platform"),
			algorithm("239-sliding-window-maximum", "Sliding Window Maximum"),
			algorithm("347-top-k-frequent-elements", "Top K Frequent Elements"),
		],
		deliverable: "Deliver a load-tested serving optimization with before-and-after p50/p95 latency, throughput, saturation point, and rollback notes.",
		evidence: ["Benchmark report with reproducible load harness", "Failure-injection and backpressure verification"],
		stretch: ["Compare static vs. dynamic batching across skewed sequence-length distributions."],
	}),
	makeModule({
		id: "capstone-interview-defense",
		phase: "capstone",
		level: "core",
		effort: "compact",
		title: "Capstone narrative & system-design defense",
		summary: "Defend architecture, modeling, eval, and scaling trade-offs clearly under questioning — grounded in measured evidence rather than buzzwords.",
		prerequisiteIds: ["foundation-08-systems-baseline"],
		resources: [
			{ courseId: "stanford-cs329s-2022", selection: "Communicating system trade-offs, failure modes, and stakeholder constraints." },
			{ courseId: "applied-llms", selection: "Strategic engineering decisions and operational pragmatism." },
		],
		exercises: [
			systemDesign("sd-real-time-ml-inference", "Inference System Design Review"),
			algorithm("150-evaluate-reverse-polish-notation", "Evaluate Reverse Polish Notation"),
			algorithm("155-min-stack", "Min Stack"),
		],
		deliverable: "Record a 10-minute architecture walkthrough and complete one timed ML/coding mock plus one AI system-design mock.",
		evidence: ["Written architecture defense memo", "Mock rubric scores and prioritized gap list"],
		stretch: ["Re-explain the weakest design trade-off from memory after a 48-hour delay."],
	}),
];

export const trackSchedules: Record<TrackId, { coreIds: string[]; capstoneIds: string[] }> = {
	"all-rounder": {
		coreIds: [
			"llm-modern-architecture-map",
			"applied-agent-harnesses",
			"applied-agent-evals",
			"rl-mdp-and-value-methods",
			"rl-policy-gradients-and-ppo",
			"rl-verifiers-and-self-improvement",
			"sys-inference-and-kv-cache",
			"sys-production-ml-and-drift",
		],
		capstoneIds: ["capstone-agent-system", "capstone-interview-defense"],
	},
	"applied-ai": {
		coreIds: [
			"applied-retrieval-and-ranking",
			"applied-rag-and-grounding",
			"applied-agent-harnesses",
			"applied-agent-evals",
			"applied-agent-security-reliability",
			"rl-mdp-and-value-methods",
			"rl-policy-gradients-and-ppo",
			"rl-verifiers-and-self-improvement",
			"sys-production-ml-and-drift",
		],
		capstoneIds: ["capstone-agent-system", "capstone-interview-defense"],
	},
	"model-post-training": {
		coreIds: [
			"llm-modern-architecture-map",
			"llm-transformer-from-scratch",
			"llm-training-stability-and-scaling",
			"rl-mdp-and-value-methods",
			"rl-policy-gradients-and-ppo",
			"rl-preference-and-rlhf",
			"rl-verifiers-and-self-improvement",
			"sys-inference-and-kv-cache",
		],
		capstoneIds: ["capstone-post-training-experiment", "capstone-interview-defense"],
	},
	"ml-infrastructure": {
		coreIds: [
			"llm-modern-architecture-map",
			"llm-transformer-from-scratch",
			"llm-training-stability-and-scaling",
			"sys-inference-and-kv-cache",
			"sys-distributed-and-kernels",
			"sys-production-ml-and-drift",
		],
		capstoneIds: ["capstone-serving-optimization", "capstone-interview-defense"],
	},
};
