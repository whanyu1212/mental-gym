# DSA from scratch

Use the same **topic → language → implementation** layout as LeetCode:

```text
dsa_from_scratch/
├── Cargo.toml               # One crate for all from-scratch Rust implementations
├── Cargo.lock
├── lib.rs                   # Registers Rust topic modules
├── arrays/
│   ├── python/
│   │   ├── README.md
│   │   ├── common_operations.py
│   │   ├── dynamic_array.py
│   │   └── matrix.py
│   └── rust/                # Rust-first: the array as a container
│       ├── mod.rs
│       ├── common_operations.rs
│       ├── dynamic_array.rs
│       ├── array_stack.rs
│       ├── circular_buffer.rs
│       ├── matrix.rs
│       ├── algorithms.rs
│       └── builtin_array_functions.md
├── graph/python/
├── hashing/
│   ├── python/
│   └── rust/                # Rust-first: hash functions, hash tables, sets
├── linked_list/python/
├── sorting/python/
├── stack_queue/python/
├── two_pointers/python/
└── ...
```

Existing topic names and implementation files are preserved. Create `julia/`,
`typescript/`, or `rust/` directories under a topic when adding that language;
do not recreate a top-level language directory.

Run a Python implementation from the repository root:

```bash
uv run python src/dsa_from_scratch/arrays/python/common_operations.py
uv run --locked pytest tests/dsa_from_scratch/
```

See [Python arrays](arrays/python/README.md) for fixed-capacity operations,
a dynamic array, a flat-backed matrix, complexity notes, and comparisons with
Python containers.

Python tests stay in `tests/dsa_from_scratch/` and import via package paths
(`from <topic>.python.<module> import ...`), which works out of the box because
`src/dsa_from_scratch` is on pytest's `pythonpath` in `pyproject.toml`.

## Rust

All from-scratch Rust implementations share this directory's Cargo crate. The
array topic is Rust-first: basic operations in `arrays/rust/common_operations.rs`,
plus a dynamic array, array stack, circular buffer, matrix and classic in-place
algorithms, each with unit tests beside it; see
[`arrays/rust/README.md`](arrays/rust/README.md) for the index, std comparisons and
complexity table. Hashing is Rust-first too: hash functions, a direct address
table, chaining and open-addressing hash maps, and a hash set, indexed in
[`hashing/rust/README.md`](hashing/rust/README.md). The `rand` dependency and
its locked version are retained. LeetCode has a separate crate at `src/leetcode/Cargo.toml`.

For a new implementation, add its file to `<topic>/rust/` and declare it in that
directory's `mod.rs`, such as `pub mod prefix_sum;`. Keep its unit tests in a
`#[cfg(test)]` module beside the implementation. A new Rust topic also needs a
declaration in the crate's `lib.rs`:

```rust
#[path = "sorting/rust/mod.rs"]
pub mod sorting;
```

Run from the repository root:

```bash
cargo test --locked --manifest-path src/dsa_from_scratch/Cargo.toml
cargo fmt --manifest-path src/dsa_from_scratch/Cargo.toml --check
cargo clean --manifest-path src/dsa_from_scratch/Cargo.toml
```

The LeetCode problem generator does not scan this directory: these are reusable
data structures and algorithm templates, not problem-page solutions.
