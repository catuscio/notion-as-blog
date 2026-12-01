# Multilingual README audit — 2026-12-02

English, Korean, Japanese and Simplified Chinese READMEs were checked against the current implementation.

Corrected Node/npm requirements and install commands, TypeScript badge, metadata-only search, conditional required fields, pinned posts, slug validation, PublicOnDetail schema scope, self-hosted fonts, Organization logo/social sources, conditional About navigation, request-driven revalidation and response codes, BuildKit secret setup, and standalone asset-copy instructions. Added the same validation commands in all four languages.

Validation: all local Markdown/HTML file links resolve; all four documents have 13 top-level sections and 20 fenced examples. Executable examples match after removing translated comments, except the intentional Korean `lang: "ko"` example. `git diff --check` passes. No application code changed during this documentation audit. Runtime and browser checks are recorded in the security, SEO and refactoring reports. Container builds and live deployment are not certified by this documentation review.

Commit messages must be written in English.
