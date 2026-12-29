# <img src=".claude-plugin/icon.png" width="36" alt=""> Vault Editor

Read, edit and comment on your Obsidian vault, or any folder of markdown, right beside Claude.

Claude Code shows a linked markdown file as raw text, with `[[links]]` and footnotes left as code. With this plugin, the pages Claude links to open as clean pages instead:

- **It reads like Obsidian.** `[[wikilinks]]`, embedded pages and pictures, callouts, formulas, footnotes, tables and task lists all work. Hover over a link to see the start of its page.
- **It keeps up with Claude.** When Claude changes the page you have open, the new text appears and what changed lights up. A button takes you to changes further down.
- **Finding pages.** Search names and text with Cmd+O, browse folders with Cmd+\, jump around a long page from Contents, see what changed lately, and see which pages link to this one.
- **Editing the page as it looks.** Press Cmd+E and type into the page itself, then Cmd+S to save. It stays where it was and looks the same, and the markdown shows only where your cursor is. Typing `[[` offers page names, a checkbox can be clicked, and Cmd+click opens a link. One button switches to the plain text and back. The file keeps exactly what you wrote: nothing is reformatted.
- **Nothing gets lost.** If Claude or anything else changed the file while you were editing, nothing is overwritten: you see both versions and choose. Unsaved changes are still there after you leave the page. One button opens the page in Obsidian, or in the app you use for markdown.
- **Comments, like in a shared doc.** Select some words, press C, and say what's off, on as many pages as you like. Then tell Claude in chat to take a look at what you said. It reads your comments, makes the changes, and answers each one on the page.

On Linux, use Ctrl for Cmd.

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

### Keeping pages read-only

Put a file named `.vault-editor.json` in a folder to say which folders and pages in it can't be edited in the reader. You can still comment on them.

```json
{ "readOnly": ["archive", "notes/contract.md"] }
```

A mistake in this file locks the whole folder, and the page says what to fix. It only affects this editor, not Claude or your other apps.

## What it runs

- When a session starts, it finds the project (the nearest folder above with `.obsidian` or `.git`, or else the session's own folder) and starts a small reader, `server/reader.py`, on port 8795. It checks on the reader every minute, and the reader quits ten minutes after the last session or page needs it.
- It gives Claude two tools: one reads your open comments, and one answers them. When you send a message and there are new comments, it adds a line telling Claude how many and on which pages. Claude reads them when you ask.
- It changes how links to markdown pages are drawn in Claude's messages. The messages themselves never change. While the reader is down, links open the way they did before.
- In `~/.claude/vault-editor/` it keeps a list of the folders you opened, and in `before/` the text each save replaced: the last 50 versions of a page, for a month. In `comments/` it keeps the comments you leave, until you clear them. Unsaved changes stay in your browser.

## What it can see, change and send

- **It sends nothing anywhere by itself.** What Claude reads, such as your comments when you ask it to look, goes to Claude like the rest of your chat. The reader listens on this computer only, and pages can't run scripts or load anything from the web.
- **It writes a page only when you press Save.** It refuses if the file changed after you opened it.
- **It opens another app only when you press the Open button**, and only for a markdown page.
- It shows markdown, pictures and PDFs in the folders you opened, and nothing else: no code, no settings or key files, nothing in hidden folders except `.claude`. It never opens your home folder as a whole.
- Websites can't read or save your pages through it. **Other programs running on this computer can**, while the reader is up, and they could also leave a comment that Claude takes for yours. If you share the computer with people you don't trust, don't use this.

## Problems

If links still open as raw text, run `python3 server/reader.py open <your folder>` in the plugin's folder. It prints the folder's address, or what went wrong. Use `python3 server/reader.py serve` to run the reader in the terminal and see its errors. Set `VAULT_EDITOR_PORT` to use another port.

## Working on it

```
claude --plugin-dir .            # try it
claude plugin test .             # the chat side
python3 tests/test_reader.py     # the reader
```

What's next is in the [issues](https://github.com/AlexHagemeister/vault-editor/issues). Three libraries and a few icons are copied in. [mistune](https://github.com/lepture/mistune) (BSD) turns markdown into HTML, and [latex2mathml](https://github.com/roniemartinez/latex2mathml) (MIT) turns formulas into something browsers can draw; both are trimmed. [CodeMirror](https://codemirror.net) (MIT) is the box you type in, as one file that `build/codemirror` can make again. The icons are from [Lucide](https://lucide.dev) (ISC).

MIT license. Made by [Alex Hagemeister](https://alexhagemeister.dev).
