---
title: Policy Gradients, Baselines & PPO
description: Deriving the policy-gradient theorem from scratch, reducing variance with reward-to-go and GAE, and why PPO's clipped objective and implementation details matter.
category: Reinforcement Learning
order: 1
status: stable
kind: course
courseId: openai-spinningup
moduleId: rl-policy-gradients-and-ppo
sourceUrl: https://spinningup.openai.com/en/latest/spinningup/rl_intro3.html
relatedExercises:
  - domain: ml
    slug: 125-discounted-returns-to-go
  - domain: ml
    slug: 131-advantages-from-returns
  - domain: ml
    slug: 132-reinforce-policy-loss
  - domain: ml
    slug: 133-ppo-clipped-objective
  - domain: ml
    slug: 161-l2-gradient-clipping
tags:
  - rl
  - policy-gradients
  - ppo
  - spinning-up
  - post-training
---

# Policy Gradients, Baselines & PPO

Policy-gradient methods optimize a parameterized stochastic policy $\pi_\theta(a \mid s)$ directly by gradient ascent on expected return. They sit at the foundation of both classic deep RL (VPG, TRPO, PPO) and modern LLM post-training (RLHF, GRPO, RLVR).

## 1. Where Policy Optimization Fits

| Family | What it learns | Sample efficiency | Stability & scaling |
| --- | --- | --- | --- |
| **Value-based (DQN)** | Action-value $Q_\phi(s, a)$, acts greedily | Higher (off-policy replay) | Struggles with continuous or huge action spaces |
| **On-policy Policy Gradient (VPG, TRPO, PPO)** | Policy $\pi_\theta(a \mid s)$ directly (+ critic $V_\phi$) | Lower (fresh rollouts per update) | Works naturally on discrete token vocabularies and continuous control |
| **Off-policy Actor-Critic (DDPG, TD3, SAC)** | Both $\pi_\theta$ and $Q_\phi$ from replay buffer | High | Sensitive to Q-overestimation and critic hyperparameters |

**Key mental model:** Value methods learn *which actions look good* and derive a policy indirectly. Policy gradients directly nudge the probability of trajectories proportional to how much better than expected they turned out.

## 2. The Policy Gradient Theorem

Let a trajectory be $\tau = (s_0, a_0, s_1, a_1, \dots, s_T)$ with finite-horizon undiscounted return $R(\tau) = \sum_{t=0}^{T} r_t$ (or discounted return $R_\gamma(\tau) = \sum_{t=0}^{T} \gamma^t r_t$) and objective $J(\pi_\theta) = \mathbb{E}_{\tau \sim \pi_\theta}[R(\tau)]$. Using the log-derivative trick ($\nabla_\theta P(\tau \mid \theta) = P(\tau \mid \theta)\,\nabla_\theta \log P(\tau \mid \theta)$):

$$
\nabla_\theta J(\pi_\theta) = \mathbb{E}_{\tau \sim \pi_\theta}\!\left[\nabla_\theta \log P(\tau \mid \theta)\, R(\tau)\right]
$$

Because initial state probabilities $\rho_0(s_0)$ and environment transitions $P(s_{t+1} \mid s_t, a_t)$ do **not** depend on $\theta$, their gradients vanish when differentiating $\log P(\tau \mid \theta)$:

$$
\nabla_\theta J(\pi_\theta) = \mathbb{E}_{\tau \sim \pi_\theta}\!\left[\sum_{t=0}^{T} \nabla_\theta \log \pi_\theta(a_t \mid s_t)\, R(\tau)\right]
$$

**Why this matters:** You never need a differentiable environment model. You only need to sample rollouts from $\pi_\theta$, score them, and backpropagate through $\log \pi_\theta(a_t \mid s_t)$.

## 3. Reducing Variance Without Adding Bias

Raw REINFORCE using full-trajectory return $R(\tau)$ has massive variance. Three standard improvements tighten the gradient estimate:

1. **Reward-to-go (causality):** Action $a_t$ cannot affect rewards earned *before* time $t$. For the undiscounted return $R(\tau) = \sum_{k=0}^{T} r_k$, replacing $R(\tau)$ with undiscounted reward-to-go $\hat{R}_t = \sum_{k=t}^{T} r_k$ is an **exact unbiased** variance reduction. For the discounted objective $R_\gamma(\tau) = \sum_{k=0}^{T} \gamma^k r_k$, the exact unbiased per-step weight is $\gamma^t G_t$, where $G_t = \sum_{k=t}^{T} \gamma^{k-t} r_k$. *(In practice, many deep RL implementations—including PPO—drop the leading $\gamma^t$ factor and use $G_t$ directly, trading a small bias against late-step gradient shrinkage.)*
2. **State-dependent baseline $b(s_t)$:** Subtracting any function of state alone leaves the expected gradient unchanged because $\mathbb{E}_{a_t \sim \pi_\theta}[\nabla_\theta \log \pi_\theta(a_t \mid s_t)\,b(s_t)] = b(s_t)\nabla_\theta \sum_a \pi_\theta(a \mid s_t) = 0$. Setting $b(s_t) \approx V^\pi(s_t)$ turns the weight into the **advantage** $A^\pi(s_t, a_t) = Q^\pi(s_t, a_t) - V^\pi(s_t)$: positive means better than average at state $s_t$, negative means worse.
3. **Generalized Advantage Estimation ($\text{GAE}(\lambda)$):** Blends low-variance 1-step TD residuals $\delta_t = r_t + \gamma V(s_{t+1}) - V(s_t)$ with low-bias Monte Carlo returns:

$$
\hat{A}_t^{\text{GAE}(\gamma, \lambda)} = \sum_{l=0}^{T-t} (\gamma \lambda)^l \delta_{t+l}
$$

- $\lambda = 0$: 1-step TD (lowest variance, highest bias if $V_\phi$ is inaccurate).
- $\lambda = 1$: Monte Carlo with baseline (unbiased, highest variance).
- $\lambda \approx 0.95$: the practical default across control and RLHF.

## 4. From VPG to PPO

**Why Vanilla Policy Gradient fails in practice:** In supervised learning, a bad gradient step hurts one batch and the next batch recovers. In RL, a bad step breaks $\pi_\theta$, which then collects garbage trajectories, causing **policy collapse** you cannot easily recover from.

TRPO solved this with an explicit KL-divergence trust region solved via conjugate gradients and line search. **PPO-Clip** gets similar stability with first-order SGD by defining the probability ratio between the updated and rollout policies:

$$
r_t(\theta) = \frac{\pi_\theta(a_t \mid s_t)}{\pi_{\theta_{\text{old}}}(a_t \mid s_t)}
$$

and maximizing the clipped surrogate objective:

$$
L^{\text{CLIP}}(\theta) = \mathbb{E}_t\!\left[\min\!\Big(r_t(\theta)\hat{A}_t,\; \text{clip}\big(r_t(\theta),\, 1-\epsilon,\, 1+\epsilon\big)\hat{A}_t\Big)\right]
$$

**Piecewise intuition (the part worth memorizing):**
- **When $\hat{A}_t > 0$ (good action):** Increasing $\pi_\theta$ increases the objective, **until** $r_t(\theta) > 1 + \epsilon$, where the clip flattens the gradient to zero. The policy cannot overshoot on one lucky rollout.
- **When $\hat{A}_t < 0$ (bad action):** Decreasing $\pi_\theta$ increases the objective, **until** $r_t(\theta) < 1 - \epsilon$, where the clip again zeroes out the gradient.
- **Asymmetry check:** Because $\min$ takes the pessimistic bound, moving in the *wrong* direction (e.g., increasing probability of a bad action so $r_t > 1 + \epsilon$) is **not** clipped—the penalty stays active.

## 5. Implementation Details That Make PPO Actually Converge

Per CleanRL's *37 Implementation Details of PPO*, the paper formula alone is rarely enough:

- **Per-minibatch advantage normalization:** Zero-mean, unit-std normalization stabilizes step scale across reward magnitudes.
- **Global gradient norm clipping** (e.g. `max_grad_norm = 0.5`) prevents occasional high-advantage outliers from exploding weights.
- **KL divergence diagnostics & early stopping:** Track approximate KL $\mathbb{E}[(r_t - 1) - \log r_t]$ and **clip fraction** each epoch; if KL jumps above a target threshold, stop early on the current rollout batch.
- **Separate or carefully weighted value loss:** If actor and critic share trunk parameters, an unscaled value loss can destabilize policy representations.
- **Deterministic mask / truncation handling:** Never confuse time-limit truncation (bootstrap $V(s_{T+1})$) with true terminal failure ($V = 0$).

## 6. Bridge to Modern LLM Post-Training

In LLM RL (RLHF / RLVR / GRPO), the state is the prompt plus generated prefix, each generated token is an action, and the reward arrives at the end (from a reward model or a deterministic verifier):

- **KL penalty to reference policy $\pi_{\text{ref}}$:** Prevents the policy from hacking the reward model or drifting into unreadable text: $r_{\text{total}} = r_{\text{env}} - \beta\,D_{\text{KL}}(\pi_\theta \,\|\, \pi_{\text{ref}})$.
- **Why GRPO became popular for reasoning / RLVR:** In standard PPO for LLMs, the value critic $V_\phi$ is as large as the policy model and noisy when rewards are sparse and outcome-only. GRPO drops the critic and estimates the baseline by sampling a group of $G$ completions for the same prompt and normalizing each completion's reward against the group mean and standard deviation:

$$
\hat{A}_i = \frac{R_i - \text{mean}(\{R_1, \dots, R_G\})}{\text{std}(\{R_1, \dots, R_G\})}
$$

## Self-Check Recall

1. Why do environment transition dynamics $P(s_{t+1} \mid s_t, a_t)$ disappear from the policy gradient?
2. Prove in two lines why subtracting a state-only baseline $b(s_t)$ introduces zero bias.
3. What happens to $\nabla_\theta L^{\text{CLIP}}$ when $\hat{A}_t < 0$ and $r_t(\theta) = 0.7$ with $\epsilon = 0.2$? What if $r_t(\theta) = 1.4$?
4. Why does treating a horizon timeout as a terminal state corrupt value estimation?
5. What architectural cost does GRPO remove compared to PPO in LLM post-training, and what trade-off does it introduce?
