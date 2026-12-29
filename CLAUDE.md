# Vault Editor: agent instructions

A Claude Code plugin that opens markdown folders as clean pages beside the chat. [README.md](README.md) says what it does and what it promises. Those promises (sends nothing anywhere, shows only pages, pictures and PDFs, runs on the Python that comes with a Mac) are rules here: if a change would break one, stop and raise it.

## How it fits together

- `hooks/` runs inside Claude Code. It starts the reader and points markdown links in Claude's messages at it.
- `server/reader.py` is the reader: a local web server for the folders a person opened. `render.py` turns markdown into HTML. The `.js` files and `style.css` are what runs in the page.
- `server/mistune/` is a copy of someone else's library. `VENDORED.txt` says what was changed.

## Rules

- **Nothing to install.** The reader uses Python's standard library and the bundled mistune only, and runs on Python 3.9.
- **A page is untrusted.** Markdown may come from anywhere, so nothing in it may run, load something from the web, or reach another folder. A new way in gets a test that tries it.
- **This repo will be public.** Nothing personal goes into code, commits, PRs, issues or the sample notes.
- **Plain words** in the interface and the docs. No em dashes.

## How work happens

- State lives in GitHub: issues for what is next, PRs for what happened and why. No status or progress files in the repo.
- One change, one branch, one PR, squash-merged. The PR body opens with "Agent:" when an agent wrote it, says what changed and why, lists the judgment calls, and shows how it was checked. It says `Fixes #N` for each issue it closes.
- Refine every code PR before merging it (the `refine` skill): fresh reviewers, fixes, then a check in the running reader. The report goes on the PR as a comment.
- Try a change in a browser, not only in tests, on a copy of `sample/`. `VAULT_EDITOR_PORT` and `VAULT_EDITOR_HOME` keep a trial apart from the reader in daily use.
- Making the repo public, releasing, and submitting to a directory are Alex's calls.
