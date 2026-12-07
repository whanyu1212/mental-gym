---
title: Rust — Start Here
slug: rust-start-here
description: Install Rust, create a Cargo scratch project in build/scratch/, and run a small program with a passing unit test.
category: Languages
order: -2
status: stable
kind: concept
tags:
  - rust
  - foundations
---

# Rust — Start Here

Rust compiles ahead of time and uses ownership rules to prevent many memory errors. Cargo is the standard tool for creating, building, running, and testing Rust packages.

Mental Gym does **not** have a Cargo project at the repository root (its practice crates live in `src/leetcode/Cargo.toml` and `src/dsa_from_scratch/Cargo.toml`). Keep your scratch Cargo package inside the gitignored `build/scratch/` directory so disposable build output and lockfiles stay out of version control.

## Install and verify Rust

Use the [official Rust installer](https://www.rust-lang.org/tools/install). For most developers, the recommended `rustup` installer provides `rustc`, `cargo`, and the toolchain manager together. The Rust Book's [installation chapter](https://doc.rust-lang.org/book/ch01-01-installation.html) also covers linker prerequisites and `PATH` troubleshooting.

From any terminal, verify both tools:

```sh
rustc --version
cargo --version
```

This repository was validated with `rustc 1.93.0` and newer stable releases (`rustc 1.100.0`). Any current stable release should work.

## Create a scratch Cargo package

From the Mental Gym repository root, create a standalone package inside `build/scratch/`:

```sh
mkdir -p build/scratch
cargo new --vcs none build/scratch/rust_first
cd build/scratch/rust_first
```

If that directory already exists, choose a new scratch name. Cargo creates this layout:

```text
rust_first/
├── Cargo.toml
└── src/
    └── main.rs
```

`Cargo.toml` is the package manifest. `src/main.rs` is the binary entry point. `--vcs none` avoids initializing another Git repository.

## Write a program and a test

Replace `src/main.rs` with:

```rust
fn normalize_scores(scores: &[i32]) -> Result<Vec<f64>, String> {
    let Some(&maximum) = scores.iter().max() else {
        return Err(String::from("scores must not be empty"));
    };
    if maximum <= 0 {
        return Err(String::from("maximum score must be positive"));
    }

    let max_f = f64::from(maximum);
    Ok(scores
        .iter()
        .map(|&score| ((f64::from(score) / max_f) * 100.0).round() / 100.0)
        .collect())
}

fn main() {
    match normalize_scores(&[2, 3, 4]) {
        Ok(normalized) => println!("{normalized:?}"),
        Err(message) => println!("Error: {message}"),
    }
}

#[cfg(test)]
mod tests {
    use super::normalize_scores;

    #[test]
    fn normalizes_positive_scores() {
        assert_eq!(normalize_scores(&[2, 3, 4]), Ok(vec![0.5, 0.75, 1.0]));
    }

    #[test]
    fn rejects_empty_scores() {
        assert!(normalize_scores(&[]).is_err());
    }
}
```

Run these commands **inside `build/scratch/rust_first`**, the directory containing this scratch `Cargo.toml`:

```sh
cargo run
cargo test
```

Expected program output:

```text
[0.5, 0.75, 1.0]
```

The test summary should include:

```text
test result: ok. 2 passed; 0 failed
```

Cargo may print build status and executable paths around those lines. The official [Hello, Cargo! chapter](https://doc.rust-lang.org/book/ch01-03-hello-cargo.html) explains `cargo new`, `build`, `run`, and `check`; the [Cargo testing guide](https://doc.rust-lang.org/cargo/guide/tests.html) explains unit and integration test locations.

## Read the first Rust syntax

- `fn normalize_scores(scores: &[i32]) -> Result<Vec<f64>, String>` borrows a slice of signed 32-bit integers and returns either `Ok(Vec<f64>)` or `Err(String)`.
- `let Some(&maximum) = ... else { return Err(...); }` handles the empty-slice case immediately before dividing.
- `match` must cover both `Result` variants (`Ok` and `Err`).
- `println!` and `assert_eq!` are macros; the `!` is part of their names.
- `#[cfg(test)]` compiles the test module only for test builds.
- `use super::normalize_scores` brings the parent module's private function into the test module.

Rust's [official `Result` documentation](https://doc.rust-lang.org/std/result/) lists its variants and helpers. You do not need to memorize them yet; notice that failure is visible in the type and control flow.

## Useful Cargo commands

Run these from a Cargo package directory:

```sh
cargo check   # type-check and borrow-check without producing the final executable
cargo run     # build and run the binary
cargo test    # build and run tests
cargo fmt     # format Rust source
```

`cargo check` is the fast feedback loop while editing. Run `cargo test` before you call an exercise complete.

## Troubleshooting

**`cargo: command not found` or `rustc: command not found`** — Restart the terminal after installing. `rustup` normally places tools in `.cargo/bin` under your user directory and adds that directory to `PATH`; follow the official install page if the change did not take effect.

**`could not find Cargo.toml`** — You are in the wrong directory. Change into `build/scratch/rust_first`, not the Mental Gym root.

**`destination already exists` from `cargo new`** — Choose a different scratch directory name, or continue in the existing one only if it contains this exercise.

**A linker error appears** — Rust itself is installed, but native linker tools are missing. Follow the platform-specific prerequisites in the Rust Book installation chapter; macOS commonly needs the Xcode command-line tools, Linux a GCC or Clang toolchain, and Windows the requested Visual Studio C++ tools.

**The test says `0 passed`** — Check that `#[test]` is directly above the function and that the test is inside the `#[cfg(test)] mod tests` block.

## Where this fits in Mental Gym

The scratch Cargo package is local practice; it does not feed the Astro site. Once you are ready to compare with Mental Gym's solutions, starter problem pages such as Contains Duplicate and Valid Anagram include Rust solution tabs alongside Python, and the [Rust learning track](../../learn/rust/) links directly to them.

Next, read [Rust Essentials](../rust-essentials/) for ownership, borrowing, slices, strings, structs and enums, iterators, and collections. Return to the [Rust learning track](../../learn/rust/) at any time, or use the [Rust DSA toolkit](../rust-dsa-toolkit/) after the foundations feel familiar.
