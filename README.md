# Vault Editor

Read, search and comment on your Obsidian vault, or any folder of markdown, right beside Claude.

Claude Code shows a linked markdown file as raw text, with `[[links]]` and footnotes left as code. With this plugin, the pages Claude links to open as clean pages instead:

- **Links that work.** `[[wikilinks]]`, `![[embeds]]`, footnotes, tables and task lists look the way they do in Obsidian. Hover over a link to see the start of its page.
- **Finding pages.** Search names and text with Cmd+O, browse folders with Cmd+\\, see what changed lately, and see which pages link to this one.
- **Comments.** Select some words, press C, and say what's off. "Copy for Claude" turns your comments from any number of pages into one message.

It can't edit pages yet. That comes before the first public release.

## Install

In a terminal session of Claude Code:

```
/plugin install vault-editor --marketplace AlexHagemeister/vault-editor
```

In the desktop app: **+** next to the prompt box, then Plugins, Add marketplace with `AlexHagemeister/vault-editor`, then Add plugin.

It needs macOS or Linux, and Python 3.9 or later as `python3`. Nothing else to install.

## Use

Start a session in your vault or project and ask Claude about something in it. Links to markdown pages in its replies open in the reader. In the desktop app that is the browser pane beside the chat.

`http://localhost:8795` lists the folders you have opened. The `sample` folder here is a small made-up vault to try.

## What it runs

- When a session starts, it finds the project (the nearest folder above with `.obsidian` or `.git`) and starts a small reader, `server/reader.py`, on port 8795. It checks on the reader every minute, and the reader quits ten minutes after the last session or page needs it.
- It changes how links to markdown pages are drawn in Claude's messages. The messages themselves never change. While the reader is down, links open the way they did before.
- It keeps a list of the folders you opened in `~/.claude/vault-editor/`. Comments stay in your browser until you clear them.

## What it can see and send

- **It sends nothing anywhere.** The reader listens on this computer only, and pages don't load pictures from the web.
- **It never writes your files.**
- It shows markdown, pictures and PDFs in the folders you opened, and nothing else: no code, no settings or key files, nothing in hidden folders except `.claude`.
- Any program running on this computer can ask the reader for those pages while it is up.

## Problems

If links still open as raw text, run `python3 server/reader.py open <your folder>` in the plugin's folder, which prints the folder's address, or `python3 server/reader.py serve` to see an error. Set `VAULT_EDITOR_PORT` to use another port.

## Working on it

```
claude --plugin-dir .            # try it
claude plugin test .             # the chat side
python3 tests/test_reader.py     # the reader
```

What's next is in the [issues](https://github.com/AlexHagemeister/vault-editor/issues). `server/mistune` is a copy of [mistune](https://github.com/lepture/mistune), which turns markdown into HTML.

MIT license.
