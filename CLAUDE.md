# Vault Editor: agent instructions

A Claude Code plugin that opens markdown folders as clean pages beside the chat. [README.md](README.md) says what it does and what it promises. Those promises (sends nothing anywhere, shows only pages, pictures and PDFs, runs on the Python that comes with a Mac) are rules here: if a change would break one, stop and raise it.

## How it fits together

- `hooks/` runs inside Claude Code. It starts the reader, finds the links in Claude's messages, and asks the reader which page each one names.
- `server/reader.py` is the reader: a local web server for the folders a person opened, and the `open` command.
- `server/vault.py` has the files in one folder: what may be shown, which file a link names, search, and saving. **The rules for links live only here**, so a link opens the same page from chat and from another page.
- `server/join.py` joins what someone typed with what changed in the file meanwhile, and only when the two plainly don't touch. A wrong join is much worse than a question, so when in doubt it gives up.
- `server/comments.py` keeps the comments people leave. `hooks/` tells Claude that there are some, and gives it the tools to read and answer them. **The workflow to design for:** leave comments on a few pages, then say in chat "take a look at what I said".
- `server/render.py` turns markdown into HTML, with Obsidian's syntax added to mistune as rules. `formula.py` draws LaTeX, and `pages.py` puts the page around it.
- `server/myst.py` adds MyST (figures, tabs, notes, references), only for a page with a sign of it (`is_myst`). Every other page takes the old path and must come out the same. `typing.js` has the same patterns, and a test compares them. For the editor, `Folder.pieces` gets the whole page too, so that numbers and references in a part are right. A label on another page is found by `Folder.labeled` in `vault.py`, which goes through a page only when a label on it is asked for. Tabs are worked by `reader.js`, and `reveal` there opens whatever hides a comment, a change or a link's target.
- `server/reader.js`, `comments.js`, `editor.js`, `changes.js` and `live.js` run in the page, in that order, and share names. `live.js` keeps an open page up with its file.
- `server/changes.js` marks what changed since the person last saw the page. It compares the page's pieces (paragraphs, rows) with the ones `server/seen.py` kept, and a piece counts as seen only when someone was there to look at it. **When in doubt, mark it:** people rely on the marks instead of reading a diff. Raise `FORMAT` there when pages that nobody changed would come out of `piecesOf` differently, after a change to it or to the HTML from `render.py` or `myst.py`. Otherwise every page people have seen lights up.
- `server/typing.js` is the box a page is edited in, and `editor.js` what goes around it: the file, its version, drafts, and staying at the same place. It loads only when someone edits. **The text is never turned into something else and back.** The box holds the file's own text, and what looks finished is drawn over it. Callouts, tables, formulas, pictures, embedded pages and HTML are drawn by `render.py` (`/_draw`), so there is no second way to draw them. A rule for Obsidian's syntax within a line is in both files, so change them together.
- `server/favor.py` and `favor.js` are the card that asks for a star or a coffee after a while. It asks rarely, takes no for an answer forever, and sends nothing: a button opens a page in the person's browser.
- `server/mistune/`, `server/latex2mathml/`, `server/codemirror/` and `server/icons/` are copies of other people's work. `VENDORED.txt` in each says what was changed. `build/codemirror/` is only for making the last one again. `codemirror.js` stays one file: split in two, each under the 256 KB that Claude's plugin directory reads, its Validate step stopped with "A file is too long to check for shell commands" (2026-12-29).

## Rules

- **Nothing to install.** The reader uses Python's standard library and the bundled libraries only, and runs on Python 3.9. Node is only for making `codemirror.js` again.
- **Never lose what someone typed or wrote.** An edit changes only what was typed, to the byte. A save checks the version first and keeps what it replaces. Unsaved text survives leaving the page.
- **A page is untrusted.** Markdown may come from anywhere, so nothing in it may run, load something from the web, or reach another folder. A new way in gets a test that tries it.
- **This repo will be public.** Nothing personal goes into code, commits, PRs, issues or the sample notes.
- **Plain words** in the interface and the docs. No em dashes.

## How work happens

- State lives in GitHub: issues for what is next, PRs for what happened and why. No status or progress files in the repo.
- One change, one branch, one PR, squash-merged. The PR body opens with "Agent:" when an agent wrote it, says what changed and why, lists the judgment calls, and shows how it was checked. It says `Fixes #N` for each issue it closes.
- Refine every code PR before merging it (the `refine` skill): fresh reviewers, fixes, then a check in the running reader. The report goes on the PR as a comment.
- Try a change in a browser, not only in tests, on a copy of `sample/`. `VAULT_EDITOR_PORT` and `VAULT_EDITOR_HOME` keep a trial apart from the reader in daily use. The tests don't cover the scripts in the page. After a change to `typing.js`, compare a page as read and as edited, type in odd places of odd pages, and check that the text is as expected.
- Making the repo public, releasing, and submitting to a directory are Alex's calls.
