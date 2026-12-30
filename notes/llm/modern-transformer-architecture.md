---
title: Modern LLM Architecture Map
description: Inside a modern decoder-only Transformer block — Pre-Norm RMSNorm, RoPE, GQA/MQA, SwiGLU, MoE, and KV-cache memory arithmetic.
category: LLMs
order: 1
status: stable
kind: course
courseId: stanford-cme295-2026
moduleId: llm-modern-architecture-map
sourceUrl: https://cme295.stanford.edu/
relatedExercises:
  - domain: ml
    slug: 079-encode-tokens
  - domain: ml
    slug: 088-sinusoidal-position-encoding
  - domain: ml
    slug: 089-rms-normalization
  - domain: ml
    slug: 090-split-attention-heads
  - domain: ml
    slug: 094-append-to-a-kv-cache
tags:
  - llm
  - transformers
  - architecture
  - cme295
  - inference
---

# Modern LLM Architecture Map

Almost every frontier LLM (Llama, Qwen, DeepSeek, Mistral, Gemma) is a **decoder-only Transformer** built from the same core residual block, upgraded with four targeted fixes to training stability, long-context generalization, and decode-time memory bandwidth.

## 1. Anatomy of One Modern Decoder Block

Given hidden activations $X \in \mathbb{R}^{B \times T \times d_{\text{model}}}$, modern models use **Pre-Norm** (normalize *before* each sublayer, keeping the residual highway clean so gradients flow straight back to early layers):

$$
H = X + \text{GQA}_{\text{RoPE}}\big(\text{RMSNorm}(X)\big)
$$

$$
X_{\text{out}} = H + \text{SwiGLU / MoE}\big(\text{RMSNorm}(H)\big)
$$

**Shape trace for one attention sublayer** (with $X_{\text{norm}} = \text{RMSNorm}(X)$, $n_q$ query heads, $n_{kv}$ key/value heads, $d_h = d_{\text{model}} / n_q$):
- Input $X_{\text{norm}}$: $[B, T, d_{\text{model}}]$
- Project & split heads, then apply **RoPE to $Q$ and $K$ only** (leaving $V$ unrotated):
  - $Q = \text{RoPE}(X_{\text{norm}} W_Q) \rightarrow [B, n_q, T, d_h]$
  - $K = \text{RoPE}(X_{\text{norm}} W_K),\; V = X_{\text{norm}} W_V \rightarrow [B, n_{kv}, T, d_h]$
- Causal attention scores $S = \frac{Q K^\top}{\sqrt{d_h}} + M_{\text{causal}} \rightarrow [B, n_q, T, T]$
- Output projection $O W_O \rightarrow [B, T, d_{\text{model}}]$

## 2. Four Key Upgrades Over Vanilla GPT-2

### RMSNorm (replaces LayerNorm)
Standard LayerNorm subtracts the mean and divides by standard deviation. **RMSNorm** drops mean-centering and normalizes purely by root-mean-square magnitude:

$$
\text{RMSNorm}(x) = \frac{x}{\sqrt{\frac{1}{d}\sum_{i=1}^{d} x_i^2 + \varepsilon}} \odot g
$$

- **Why:** Removes a full reduction pass across the hidden dimension (faster on GPUs) with virtually identical training stability.

### RoPE — Rotary Position Embeddings (replaces learned/sinusoidal additive positions)
Instead of adding position vectors to token embeddings at layer 0, **RoPE** rotates consecutive pairs of dimensions in $Q$ and $K$ by position-dependent angles $m\theta_i$:

$$
\langle R_m q,\; R_n k \rangle = q^\top R_{n - m} k
$$

- **Why:** The dot product between query at position $m$ and key at position $n$ depends strictly on their **relative distance** $(n - m)$, decays cleanly across frequencies, and adapts to longer context windows via base-frequency scaling (YaRN / NTK scaling) without retraining from scratch.

### MQA & GQA — Grouped-Query Attention (replaces full Multi-Head Attention)
During autoregressive decoding, generating each new token requires loading the entire cached $K$ and $V$ history from GPU HBM. Full MHA ($n_{kv} = n_q$) makes decode severely **memory-bandwidth bound**.

- **MHA ($n_{kv} = n_q$):** Highest expressivity, largest KV cache.
- **MQA ($n_{kv} = 1$):** All query heads share a single $K/V$ head; minimal KV cache, slight quality drop.
- **GQA ($1 < n_{kv} < n_q$):** Groups of $n_q / n_{kv}$ query heads share one $K/V$ head (e.g., 32 query heads sharing 8 KV heads cuts KV memory and bandwidth by **4×** at near-MHA quality).

### SwiGLU & Mixture of Experts (MoE)
- **SwiGLU FFN:** Replaces a two-matrix ReLU/GELU MLP with a three-matrix gated projection $(\text{SiLU}(x W_{\text{gate}}) \odot x W_{\text{up}}) W_{\text{down}}$. Hidden width is typically scaled to $\approx \frac{8}{3} d_{\text{model}}$ to hold parameter count constant while improving perplexity.
- **Sparse MoE:** Replaces the dense FFN with $E$ expert FFNs and a lightweight router that sends each token to only top-$k$ experts (often plus 1–2 always-on shared experts). Decouples **total capacity** (weights in memory) from **per-token FLOPs** (active parameters), at the cost of router load-balancing complexity and all-to-all communication across GPUs.

## 3. Prefill vs. Decode & KV-Cache Arithmetic

Understanding inference bottlenecks starts with one formula — the memory footprint of the KV cache for a batch of $B$ sequences of length $T$:

$$
\text{KV Bytes} = 2 \cdot B \cdot n_{\text{layers}} \cdot n_{kv} \cdot d_h \cdot T \cdot \text{bytes\_per\_elem}
$$

*(The factor of $2$ accounts for both $K$ and $V$.)*

| Phase | Dominant operation | Bottleneck | What helps |
| --- | --- | --- | --- |
| **Prefill** (reading the prompt) | Matrix–matrix multiply across all $T$ tokens in parallel | **Compute-bound** (FLOPs) | Prompt prefix caching, FlashAttention, FP8/BF16 Tensor Cores |
| **Decode** (1 new token per step) | Matrix–vector multiply loading all weights + KV cache per step | **Memory-bandwidth bound** (HBM) | Larger batching (continuous batching), GQA, KV/weight quantization, speculative decoding |

**Practical connection to agent harnesses:** Because prefill is compute-heavy and caches KV entries by exact prefix match, **mutating system prompts or inserting dynamic timestamps at the start of an agent's context invalidates prefix caching** and multiplies both time-to-first-token (TTFT) and token cost.

## 4. Decoding Controls Quick Map

Once the final linear head produces logits $z \in \mathbb{R}^{|V|}$:
1. **Temperature ($\tau$):** Scales logits $z / \tau$ before softmax. Lower $\tau$ sharpens mass onto top tokens; $\tau \to 0$ approaches greedy decoding.
2. **Top-$k$:** Keeps only the $k$ highest-probability tokens and renormalizes.
3. **Top-$p$ (nucleus):** Keeps the smallest prefix of sorted tokens whose cumulative probability reaches $p$, adapting dynamically to whether the model is confident or uncertain.
4. **Repetition penalty:** Downweights logits of tokens already present in the context window to break degenerate loops.

## Self-Check Recall

1. Why did modern LLMs switch from Post-Norm (2017 Transformer) to Pre-Norm with RMSNorm?
2. How does RoPE make attention depend on relative distance $(n - m)$ without adding an explicit $T \times T$ bias table?
3. Calculate the KV-cache size in GB (BF16 = 2 bytes) for 1 sequence of $T = 8{,}192$ tokens on a 32-layer model with $n_{kv} = 8$ and $d_h = 128$.
4. Why is decode memory-bandwidth bound while prefill is compute-bound, and how does batching shift decode toward compute?
5. Why does changing a single tool description near the top of an agent's prompt hurt latency and cost even if the total token count stays identical?
