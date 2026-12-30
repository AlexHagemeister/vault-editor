<div align="center">

<img src=".claude-plugin/icon.png" width="88" alt="">

# Vault Editor

**A better markdown viewer and editor for Claude Code Desktop**

Obsidian-style pages, right beside your chat.<br>
For your Obsidian vault, your second brain, your LLM wiki, or any markdown Claude writes.

[![License: MIT](https://img.shields.io/badge/license-MIT-7a4fd0?style=for-the-badge)](LICENSE)
[![Claude Code plugin](https://img.shields.io/badge/Claude_Code-plugin-7a4fd0?style=for-the-badge)](#install)
[![Ko-fi](https://img.shields.io/badge/Ko--fi-buy%20me%20a%20coffee-FF5E5B?style=for-the-badge&logo=ko-fi&logoColor=white)](https://ko-fi.com/V1N723QW1K)

https://github.com/user-attachments/assets/5ef24b7b-6a7f-4e3d-8628-f81a04110827

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/pictures/before-after-dark.webp">
  <img src="docs/pictures/before-after-light.webp" alt="The same markdown file twice: as raw text, and as a page in Vault Editor">
</picture>

</div>

## Install

Paste this into Claude Code:

```
Install the Vault Editor plugin for me: https://github.com/AlexHagemeister/vault-editor
```

Then start a new session in a folder with markdown files and ask Claude, *which notes should I read first?* Click one in its answer, and it opens as a page beside the chat.

Works on macOS and Linux, with Python 3.9 or later. There is nothing else to set up.

<details>
<summary><b>Install it yourself</b></summary>

**In the desktop app:** click **+** next to the prompt box, then Plugins. Choose Add marketplace, enter `AlexHagemeister/vault-editor`, then choose Add plugin.

**In a terminal session of Claude Code:**

```
/plugin marketplace add AlexHagemeister/vault-editor
/plugin install vault-editor@vault-editor
```

**Turn on updates.** They are off by default. In a terminal session, type `/plugin`, go to Marketplaces, choose `vault-editor`, and turn on auto-update.

</details>

<details>
<summary><b>Steps for Claude</b></summary>

If someone gave you this page and asked you to install the plugin:

1. Check that this is macOS or Linux, and that `python3 --version` says 3.9 or later. If not, tell them and stop.
2. Run these two. `${CLAUDE_CODE_EXECPATH:-claude}` finds Claude Code even when `claude` isn't on the path, as in the desktop app.

   ```sh
   "${CLAUDE_CODE_EXECPATH:-claude}" plugin marketplace add AlexHagemeister/vault-editor
   "${CLAUDE_CODE_EXECPATH:-claude}" plugin install vault-editor@vault-editor
   ```

3. Run `"${CLAUDE_CODE_EXECPATH:-claude}" plugin list`. It should show `vault-editor@vault-editor` as enabled. If a step failed, show them the error.
4. Make sure they get updates. Claude Code leaves automatic updates off for plugins from outside Anthropic, so ask them: *Turn on automatic updates for Vault Editor? I'd recommend it: fixes come often.* If they say yes, open their user settings (`~/.claude/settings.json`, or the one in `$CLAUDE_CONFIG_DIR`), and add `"autoUpdate": true` to the entry that step 2 made. Change nothing else in the file.

   ```json
   "extraKnownMarketplaces": {
     "vault-editor": {
       "source": { "source": "github", "repo": "AlexHagemeister/vault-editor" },
       "autoUpdate": true
     }
   }
   ```

5. Tell them it is installed, that it starts working in their next new session, and whether it updates itself. There, they can click any markdown file you mention.

To update it by hand, run `"${CLAUDE_CODE_EXECPATH:-claude}" plugin update vault-editor@vault-editor`.

</details>

## Read

Claude writes a lot of markdown: plans, specs, notes, whole wikis. Vault Editor shows it the way it was meant to look, with tables, task lists, callouts, formulas, footnotes, pictures and pages inside pages.

<table>
<tr>
<td width="50%" valign="top">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/pictures/hover-dark.webp">
  <img src="docs/pictures/hover-light.webp" alt="A link with a preview of its page">
</picture>

**Links go where they should.** `[[Wikilinks]]` work like in Obsidian. Hover over one to see the start of its page, or click through. Every page also lists the pages that link to it.

</td>
<td width="50%" valign="top">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/pictures/live-dark.webp">
  <img src="docs/pictures/live-light.webp" alt="A page with a change lit up, and a bar beside it">
</picture>

**The page keeps up with Claude.** When Claude changes a page, the new text appears and what changed stays lit until you've looked at it. That also goes for changes made while the page was closed. Then a quiet bar stays in the margin. Click it to see what it said before. A small mark shows where something was taken out.

</td>
</tr>
</table>

<table>
<tr>
<td width="50%" valign="top">

**It reads MyST too,** the markdown of Jupyter Book and Curvenote. Figures, tables, notes, tabs, cards and cross-references are drawn while you read and while you edit.

Figures and tables get their numbers, and "see Figure 3" takes you to Figure 3, on this page or another.

It doesn't run code or build bibliographies. A link to a notebook or a video says what it is, but doesn't open it.

</td>
<td width="50%" valign="top">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/pictures/myst-dark.webp">
  <img src="docs/pictures/myst-light.webp" alt="A page of technical docs written in MyST, with two numbered figures, a link to one of them, a formula and a warning">
</picture>

</td>
</tr>
</table>

Find any page by its name or its text with <kbd>Cmd</kbd> <kbd>O</kbd>. Browse folders with <kbd>Cmd</kbd> <kbd>&#92;</kbd>. Light and dark follow your system. On Linux, use <kbd>Ctrl</kbd>.

## Edit

<table>
<tr>
<td width="50%" valign="top">

**Type into the page itself.** Press <kbd>Cmd</kbd> <kbd>E</kbd> and the page stays as it is. The markdown shows only where your cursor is, like in Obsidian. Save with <kbd>Cmd</kbd> <kbd>S</kbd>.

Type `[[` to pick a page to link. Click a checkbox to tick it. One button switches to plain text and back.

**Your file keeps exactly what you wrote.** Nothing you didn't touch is reformatted.

</td>
<td width="50%" valign="top">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/pictures/edit-dark.webp">
  <img src="docs/pictures/edit-light.webp" alt="A page being edited. Only the box with the cursor in it shows its markdown">
</picture>

</td>
</tr>
</table>

Claude may be working on the same file, so saving is careful. If the file changed since you opened it, Save keeps both changes when they are in different places, and tells you. If they touch, nothing is overwritten: you see what's different and choose which version to keep. Unsaved text survives closing the page, and the last 50 versions of each page are kept for a month.

One button opens the page in Obsidian, or in the app you use for markdown.

## Comment

<table>
<tr>
<td width="50%" valign="top">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/pictures/comments-dark.webp">
  <img src="docs/pictures/comments-light.webp" alt="Two comments on a page, one of them answered">
</picture>

</td>
<td width="50%" valign="top">

Read through what Claude wrote and mark it up, like a shared doc:

1. Select some words and press <kbd>C</kbd>. Say what's off.
2. Do that on as many pages as you like.
3. Tell Claude in chat: *take a look at what I said.*

Claude reads your comments, makes the changes, and answers each one on the page. Not there yet? Reply, and tell Claude to look again.

Claude Code may ask for your OK the first time Claude reads or answers comments.

</td>
</tr>
</table>

## Who it's for

**You just want to read markdown properly.** Click any `.md` file Claude mentions, whether it's a plan, a spec or a README, and read it as a page. You don't need Obsidian.

**Claude Code runs your second brain or LLM wiki.** Your links, callouts, embedded pages and previews work the way you're used to, and you can click through the whole vault without leaving the chat. I built Vault Editor to read my own, which Claude keeps with [exocortex](https://github.com/AlexHagemeister/exocortex).

**You write technical docs with Claude.** Read a MyST draft as a page, mark it up, and fix it in place, without building the site.

It works in terminal sessions too. There, pages open in your browser.

## Your files stay yours

- **It sends nothing anywhere by itself.** What Claude reads, such as your comments when you ask it to look, goes to Claude like the rest of your chat. The reader listens on this computer only, and pages can't run scripts or load anything from the web.
- **It writes a page only when you press Save.** If the file changed after you opened it, your changes are added to it, or you are asked when both changed the same place.
- **It opens another app only when you press a button that says so:** Open, for a markdown page, or the two on the card below.
- **It asks for a star once you've used it on ten different days.** The card has a button that says *Shut up forever*, and it means it. The days are counted in a file on your computer.
- It shows markdown, pictures and PDFs in the folders you opened, and nothing else: no code, no settings or key files, nothing in hidden folders except `.claude`. It never opens your home folder as a whole.
- Websites can't read or save your pages through it. **Other programs running on this computer can**, while the reader is up, and they could also leave a comment that Claude takes for yours. If you share the computer with people you don't trust, don't use this.

<details>
<summary><b>What it runs</b></summary>

- **The only program it starts by itself is Python,** as `python3 server/reader.py open <your folder>`. Links need something on your computer to show the page, and that is the reader. It keeps running in the background as `reader.py serve`, downloads nothing, and takes no commands from the web. When you press a button that opens another app, the reader asks your computer to do that, with `open` on a Mac and `xdg-open` on Linux.
- **The plugin talks to that reader and to nothing else,** at `http://localhost:8795` on this computer (or the port you set). It sends it the folder your session is in, the links in Claude's messages (to find the page each one names), and Claude's answers to your comments. It doesn't send your messages or the rest of the chat.
- When a session starts, it finds the project (the nearest folder above with `.obsidian` or `.git`, or else the session's own folder) and starts a small reader, `server/reader.py`, on port 8795. It checks on the reader every minute, and the reader quits ten minutes after the last session or page needs it.
- It gives Claude two tools: one reads your open comments, and one answers them. They work only on your comments, and don't decide about any other tool. When you send a message and there are new comments, it adds a line telling Claude how many and on which pages. It doesn't look at, keep or change what you typed. Claude reads the comments when you ask.
- It changes how links to markdown pages are drawn in Claude's messages. The messages themselves never change. While the reader is down, links open the way they did before.
- In `~/.claude/vault-editor/` it keeps a list of the folders you opened, and in `before/` the text each save replaced: the last 50 versions of a page, for a month. In `seen/` it keeps the words of each page as you last saw them, with what its links and pictures lead to, so that it can mark what changed. What a page doesn't show, such as a hidden comment, isn't marked. If you save a page, the text before and after your save is kept there too, until you next open the page. All of that is thrown away once you haven't opened the page for a month, and what changes after that isn't marked. In `comments/` it keeps the comments you leave, until you clear them. `favor.json` counts the days you read a page until the card about a star has come up. Unsaved changes and unfinished comments stay in your browser.

</details>

<details>
<summary><b>Keep pages read-only</b></summary>

Put a file named `.vault-editor.json` in a folder to say which folders and pages in it can't be edited in the reader. You can still comment on them.

```json
{ "readOnly": ["archive", "notes/contract.md"] }
```

A mistake in this file locks the whole folder, and the page says what to fix. It only affects this editor, not Claude or your other apps.

</details>

<details>
<summary><b>If something isn't working</b></summary>

If links still open as raw text, run `python3 server/reader.py open <your folder>` in the plugin's folder. It prints the folder's address, or what went wrong. Use `python3 server/reader.py serve` to run the reader in the terminal and see its errors. Set `VAULT_EDITOR_PORT` to use another port.

</details>

## Work on it

Try it on the made-up notes in `sample/`:

```
claude --plugin-dir .            # try it
claude plugin test .             # the chat side
python3 tests/test_reader.py     # the reader
node --test tests/changes.mjs    # how changes are found
```

What's next is in the [issues](https://github.com/AlexHagemeister/vault-editor/issues). Three libraries and a few icons are copied in. [mistune](https://github.com/lepture/mistune) (BSD) turns markdown into HTML, and [latex2mathml](https://github.com/roniemartinez/latex2mathml) (MIT) turns formulas into something browsers can draw; both are trimmed. [CodeMirror](https://codemirror.net) (MIT) is the box you type in, as one file that `build/codemirror` can make again. The icons are from [Lucide](https://lucide.dev) (ISC).

## Support

Vault Editor is free and open source. If it makes your day a little better, you can buy me a coffee.

<a href="https://ko-fi.com/V1N723QW1K"><img src="https://storage.ko-fi.com/cdn/brandasset/v2/support_me_on_kofi_red.png" width="240" alt="Support me on Ko-fi"></a>

MIT license. Made by [Alex Hagemeister](https://alexhagemeister.dev).
