---
name: ripgrep match-text display artifact
description: In this environment, ripgrep's matched substrings can render as the letter "n" in bash output — looks like file corruption but isn't.
---

# ripgrep match text shows up as "n" in bash output

When running `rg` via the bash tool, the **matched** portion of each result line is
sometimes rendered as a literal `n` instead of the real text. Example: searching
`request-url|contentType|mediaKind` made lines appear as `/storage/n-url`,
`{ name, size, n }`, `row.n` — as if the source had been corrupted.

**This is a display/highlight artifact, not real file content.** The underlying files
are intact.

**Why:** rg highlights matches; in this environment the highlight markers collapse the
matched span to `n` in captured stdout.

**How to apply:** Never conclude a file is corrupted from `rg` output alone. Confirm
with the `read` tool (or `cat`/`sed` without the search term) before reacting. Only the
non-matched parts of an `rg` line are trustworthy.
