---
title: Julia DSA Quick Reference
slug: julia-dsa-toolkit
description: A task-to-tool lookup for Julia collections, DataStructures.jl helpers, Python-to-Julia translations, and operation costs while solving DSA problems.
category: Languages
order: 10
status: stable
kind: concept
tags:
  - julia
  - dsa
  - cheatsheet
  - quick-reference
---

# Julia DSA Quick Reference

Use this note when you recognize the algorithm and need the Julia spelling. Pattern notes still own the invariant.

Baseline: Julia 1.11+ with the repository's `Project.toml` (Base + standard library + `DataStructures`). Run a file from the repo root with `julia --project=. <file>`. If `DataStructures` is not installed locally yet, run `julia --project=. -e 'using Pkg; Pkg.instantiate()'` once first.

---

## Quick-Pick Table

| When you need... | Reach for... | Remember |
|---|---|---|
| Fast membership or deduplication | `Set{T}` | `in` (`∈`) / `push!` / `delete!` |
| Key → value lookup | `Dict{K, V}` | `d[k]` throws `KeyError` if missing; use `get(d, k, default)` |
| Frequency counts | `Dict{T, Int}` + `get` | `counts[x] = get(counts, x, 0) + 1` |
| Counts of `'a'..'z'` | `zeros(Int, 26)` | Index with `Int(c - 'a') + 1` (1-based) |
| Grouping / adjacency lists | `get!(Vector{T}, groups, k)` | Inserts a fresh vector only when `k` is missing |
| Stack, DFS, monotonic stack | `Vector{T}` | `push!` / `pop!` / `last` at the end |
| Queue or BFS | `DataStructures.Deque{T}` or `Vector{T}` | `push!` / `popfirst!`; `Deque` makes queue intent explicit |
| Repeated minimum or Dijkstra | `DataStructures.BinaryMinHeap{T}` | `push!`, `pop!`, `first(heap)` to peek |
| Repeated maximum | `DataStructures.BinaryMaxHeap{T}` | No value-negation trick needed |
| Lower / upper bound | `searchsortedfirst` / `searchsortedlast` | Returns 1-based index |
| Sort or preserve indices | `sort!` (`by=`, `rev=`) / `sortperm` | `sortperm(nums)` gives sorted 1-based indices |
| 2D DP grid | `zeros(Int, rows, cols)` | Matrices are column-major; `zeros(Int, r, c)` is safe |
| Memoized recursion | `Dict{Tuple{...}, V}` | Tuples hash and compare by value |
| Infinity sentinel | `typemax(Int)` or `Inf` | Adding to `typemax(Int)` wraps silently (`Int` overflows) |
| Grid coordinates | `(r, c)` tuple | 1-based `1 <= nr <= rows && 1 <= nc <= cols` |

---

## Python → Julia Cheat Sheet

| Python | Julia |
|---|---|
| `def f(nums: list[int], k: int) -> bool:` | `function f(nums::Vector{Int}, k::Int)::Bool` (or untyped `f(nums, k)`) |
| `None` | `nothing` (check with `=== nothing`) |
| `True` / `False` | `true` / `false` |
| `and` / `or` / `not` | `&&` / `\|\|` / `!` |
| `len(xs)` | `length(xs)` |
| `for i in range(n):` | `for i in 1:n` (1-based, inclusive) |
| `for i in range(n - 1, -1, -1):` | `for i in n:-1:1` |
| `for i, x in enumerate(xs):` | `for (i, x) in enumerate(xs)` (`i` starts at `1`) |
| `x in seen` | `x in seen` (or `haskey(d, k)` for `Dict` keys) |
| `d.get(k, 0)` | `get(d, k, 0)` |
| `defaultdict(list)` | `push!(get!(Vector{T}, d, k), val)` |
| `xs.append(x)` / `xs.pop()` | `push!(xs, x)` / `pop!(xs)` |
| `xs[-1]` | `xs[end]` |
| `sorted(xs)` / `xs.sort()` | `sort(xs)` / `sort!(xs)` |
| `x // y` (floor) / `trunc` | `fld(x, y)` (floors) vs `div(x, y)` or `x ÷ y` (toward zero) |
| `x % y` (Python sign) | `mod(x, y)` (divisor sign) vs `rem(x, y)` or `x % y` (dividend sign) |
| `ord(c) - ord("a")` | `Int(c - 'a') + 1` (1-based offset) |
| `"".join(parts)` | `join(parts)` |
| `a, b = b, a` | `a, b = b, a` |
| `if __name__ == "__main__":` | `if abspath(PROGRAM_FILE) == @__FILE__` |

---

## Counting, Membership, and Grouping

```julia
nums = [3, 1, 3, 2, 1, 3]

# Presence
seen = Set(nums)

# Frequency
freq = Dict{Int, Int}()
for x in nums
    freq[x] = get(freq, x, 0) + 1
end

# Grouping (like Python's defaultdict(list))
words = ["eat", "tea", "tan"]
groups = Dict{String, Vector{String}}()
for w in words
    key = String(sort!(collect(w)))
    push!(get!(Vector{String}, groups, key), w)
end
```

For lowercase ASCII letters, a typed 26-element array is faster than a `Dict`:

```julia
counts = zeros(Int, 26)
for c in "banana"
    counts[Int(c - 'a') + 1] += 1
end
```

### Check yourself

1. In Julia, `freq = Dict{Int, Int}()`. What happens if you run `freq[99]` when `99` is absent?
2. Write the one-liner that appends `val` to `groups[key]` inside a `Dict{String, Vector{Int}}`, creating an empty `Int[]` if `key` is new.

<details>
<summary>Answer</summary>

1. It throws a `KeyError: key 99 not found`. Use `get(freq, 99, 0)` when absence is expected.
2. `push!(get!(Vector{Int}, groups, key), val)`

</details>

---

## Stack, Queue, and Traversal State

A `Vector` is your stack. For a queue, `DataStructures.Deque` makes FIFO intent explicit (Julia Base's `Vector` also implements amortized O(1) `popfirst!` via an offset buffer, though `Deque` signals a true double-ended queue to readers):

```julia
using DataStructures

# Stack / iterative DFS
stack = [start]
while !isempty(stack)
    node = pop!(stack)
    # push!(stack, next_node)
end

# Queue / BFS
queue = Deque{Int}()
push!(queue, start)
while !isempty(queue)
    node = popfirst!(queue)
    # push!(queue, next_node)
end
```

For 4-directional grid traversal, remember Julia indices start at `1`:

```julia
const DIRS = ((0, 1), (1, 0), (0, -1), (-1, 0))

function neighbors(r::Int, c::Int, rows::Int, cols::Int)
    out = Tuple{Int, Int}[]
    for (dr, dc) in DIRS
        nr, nc = r + dr, c + dc
        if 1 <= nr <= rows && 1 <= nc <= cols
            push!(out, (nr, nc))
        end
    end
    return out
end
```

---

## Heaps and Top-K (`DataStructures`)

`DataStructures.jl` (included in `Project.toml`) provides both min- and max-heaps:

```julia
using DataStructures

min_heap = BinaryMinHeap{Int}()
push!(min_heap, 5, 1, 3)
smallest = first(min_heap)  # peek: 1
removed = pop!(min_heap)    # remove and return: 1

max_heap = BinaryMaxHeap([5, 1, 3])
largest = pop!(max_heap)    # 5
```

Keep the `k` largest values with a min-heap of size `k`:

```julia
function kth_largest(nums::AbstractVector{Int}, k::Int)::Int
    heap = BinaryMinHeap{Int}()
    for x in nums
        push!(heap, x)
        if length(heap) > k
            pop!(heap)
        end
    end
    return first(heap)
end
```

Julia tuples compare lexicographically, so `(dist, node)` works directly in Dijkstra's priority queue:

```julia
function dijkstra(adj::Vector{Vector{Tuple{Int, Int}}}, src::Int)
    dist = fill(typemax(Int), length(adj))
    heap = BinaryMinHeap{Tuple{Int, Int}}()
    dist[src] = 0
    push!(heap, (0, src))

    while !isempty(heap)
        d, u = pop!(heap)
        d > dist[u] && continue
        for (v, w) in adj[u]
            nd = d + w
            if nd < dist[v]
                dist[v] = nd
                push!(heap, (nd, v))
            end
        end
    end
    return dist
end
```

---

## Binary Search and Sorting

`searchsortedfirst` and `searchsortedlast` replace Python's `bisect_left` and `bisect_right`:

```julia
nums = [1, 2, 2, 2, 5]
first_idx = searchsortedfirst(nums, 2)  # 2 (first index with nums[i] >= 2)
last_idx = searchsortedlast(nums, 2)    # 4 (last index with nums[i] <= 2)
occurrences = last_idx - first_idx + 1  # 3 copies of 2
exists = first_idx <= length(nums) && nums[first_idx] == 2
```

Notice the `+ 1` difference from Python's `bisect_right`: `searchsortedlast` returns the last matching index (or `0` if every element is larger than the target), not one past the end.

Sorting and index-preserving sorting:

```julia
v = [5, 2, 9, 1]
sort!(v)                                   # in-place ascending
sort(v; rev=true)                          # non-mutating descending

records = [("ana", 31), ("bo", 25), ("cy", 31)]
sort!(records; by=r -> (-r[2], r[1]))      # age desc, name asc

order = sortperm([30, 10, 20])             # [2, 3, 1] (1-based original indices)
```

---

## 2D Grids, DP Tables, and Memoization

Use `zeros` or `fill` for scalars, and comprehensions for nested mutable containers:

```julia
dp = zeros(Int, rows, cols)          # 2D matrix of Int zeros (column-major)
adj = [Int[] for _ in 1:n]           # CORRECT: n independent empty vectors
# broken = fill(Int[], n)            # WRONG: every slot aliases the same vector
```

When writing nested loops over a `Matrix` `dp[r, c]`, Julia stores columns contiguously (column-major), so iterating `c` in the outer loop and `r` in the inner loop is cache-friendlier for large grids.

Memoize recursive states with a typed `Dict`:

```julia
function climb(n::Int, memo::Dict{Int, Int} = Dict{Int, Int}())::Int
    n <= 1 && return 1
    haskey(memo, n) && return memo[n]
    return memo[n] = climb(n - 1, memo) + climb(n - 2, memo)
end
```

---

## Trees and Linked Lists

Define linked-list or tree nodes with `mutable struct` and `Union{..., Nothing}`:

```julia
mutable struct ListNode
    val::Int
    next::Union{ListNode, Nothing}
end

ListNode(val::Int) = ListNode(val, nothing)

function reverse_list(head::Union{ListNode, Nothing})
    prev = nothing
    curr = head
    while curr !== nothing
        nxt = curr.next
        curr.next = prev
        prev = curr
        curr = nxt
    end
    return prev
end
```

### Check yourself

1. `nums = [10, 20, 20, 40]`. What do `searchsortedfirst(nums, 20)` and `searchsortedlast(nums, 20)` return?
2. Spot the bug: `buckets = fill(Int[], 3); push!(buckets[1], 7)`. What is `buckets` afterward?

<details>
<summary>Answer</summary>

1. `2` and `3` (1-based inclusive bounds). Their count is `3 - 2 + 1 = 2`.
2. `[[7], [7], [7]]`. `fill` reuses the same `Int[]` reference in every slot. Use `[Int[] for _ in 1:3]`.

</details>

---

## Operation Costs & Julia Gotchas

| Operation | Typical Cost | Notes |
|---|---|---|
| `v[i]`, `push!(v, x)`, `pop!(v)` | $O(1)$ (amortized for `push!`) | Typed `Vector{T}` avoids boxing |
| `popfirst!(deque)` / `pushfirst!(deque, x)` | $O(1)$ amortized | Both `Deque{T}` and `Vector{T}` |
| `Dict` / `Set` lookup, insert, delete | $O(1)$ expected | Hash-based; iteration order is unspecified |
| `sort!(v)` | $O(n \log n)$ | QuickSort/MergeSort depending on type |
| `searchsortedfirst` / `searchsortedlast` | $O(\log n)$ | Requires sorted input |
| `BinaryMinHeap` `push!` / `pop!` / `first` | $O(\log n)$ / $O(\log n)$ / $O(1)$ | From `DataStructures` |
| `join(parts)` or `IOBuffer` vs repeated `s *= ch` | $O(n)$ vs $O(n^2)$ | Build string pieces in `Vector` or `IOBuffer` |

| Avoid | Prefer | Why |
|---|---|---|
| `fill([], n)` | `[Int[] for _ in 1:n]` | `fill` aliases the same mutable array across slots |
| `s[i]` on UTF-8 `String` | `for c in s`, `eachindex(s)`, or `collect(s)` | Indices are byte offsets; invalid offsets throw `StringIndexError` |
| `x ÷ y` when you want floor division | `fld(x, y)` (and `mod(x, y)`) | `÷` (`div`) truncates toward zero; `-7 ÷ 2 == -3`, `fld(-7, 2) == -4` |
| Slicing `arr[l:r]` inside tight loops | `@view arr[l:r]` or pass indices | Plain array slices allocate a copy |
| Untyped `[]` for hot buffers | `Int[]` or `Tuple{Int, Int}[]` | `[]` creates `Vector{Any}`, boxing every element |
| Non-`const` global variables in functions | Pass arguments or declare `const` | Mutable untyped globals defeat type inference |

---

## Pattern Routing

| Problem signal | Julia helper | Pattern to learn |
|---|---|---|
| Unweighted shortest path | `Deque{Int}` (`push!` / `popfirst!`) | BFS |
| Weighted shortest path, non-negative edges | `BinaryMinHeap{Tuple{Int, Int}}` | Dijkstra |
| Sliding-window maximum/minimum | `Deque{Int}` of indices | [Sliding Window](../sliding_window/) |
| Pair search in sorted input | 1-based indices (`1`, `length(nums)`) | [Two Pointers](../two_pointers/) |
| Frequency or complement lookup | `Dict`, `Set`, `zeros(Int, 26)` | [Arrays & Hashing](../arrays_and_hashing/) |
| Prefix sums | `cumsum` with leading `0` | [Prefix Sum](../prefix_sum_pattern/) |

## See Also

- [Julia Essentials](../julia-essentials/) — indexing, views, broadcasting, structs, and multiple dispatch
- [Python DSA Quick Reference](../python-dsa-toolkit/) — the same job in Python
- [TypeScript DSA Quick Reference](../typescript-dsa-toolkit/) — the same job in TypeScript
- [Rust DSA Quick Reference](../rust-dsa-toolkit/) — the same job in Rust
