---
title: The Lantern guide
---

(start)=
# The Lantern guide

Lantern keeps small, dated copies of a folder. This made-up tool's guide is written in MyST, the markdown of technical docs. {ref}`flow` shows how a copy is made, and {numref}`Table %s <commands>` lists what you can type.

% A comment, which only the person writing sees.

:::{note}
You need **Lantern 2** or later. See [](#install) if you have an older one.
:::

(install)=
## Installing it

::::{tab-set}

:::{tab-item} Mac
:sync: mac
Download the app, or use a package manager:

```sh
brew install lantern
```
:::

:::{tab-item} Linux
:sync: linux
Most distributions have it under the name `lantern-backup`.

1. Install the package.
2. Add yourself to the `lantern` group.
:::

:::{tab-item} From source
Clone the project and run `make`. A build takes about a {abbr}`min (minute)`.
:::

::::

:::{tip} Try it on a small folder first
A first copy of a large folder takes a while.
:::

## How a copy is made

Press {kbd}`Ctrl` + {kbd}`B`, or wait for the clock. Only what changed since the last {term}`snapshot` is stored.

:::{figure} pictures/flow.svg
:label: flow
:alt: Three boxes in a row: folder, snapshot, store
:width: 90%

From a folder to the store. Each **snapshot** holds only the files that changed, and points to the ones that didn't.
:::

```{figure} pictures/sizes.svg
:name: sizes
:width: 260px
:align: center

How much each snapshot takes.
```

As [the chart](#sizes) shows, later copies are smaller. The size of a snapshot is about {math}`s = n \cdot c`, with $n$ changed files.

:::{warning}
Deleting the store deletes every copy. There is no undo.
:::

## Commands

:::{table} What you can type
:label: commands

| Command | What it does | Needs a store |
|---|---|:---:|
| `lantern add` | Watches a folder | no |
| `lantern copy` | Makes a snapshot now | yes |
| `lantern back` | Brings a file back | yes |

:::

:::{list-table} How long snapshots are kept
:header-rows: 1
:label: keeping

* - Age
  - Kept
* - A day
  - All of them
* - A month
  - One for each day
* - A year
  - One for each month
:::

:::{aside} Why not keep them all?
Most people never look back further than a week. {ref}`keeping` can be changed in the settings.
:::

:::{dropdown} All the settings
The settings are in `lantern.toml`:

```toml
[keep]
days = 30
months = 12
```
:::

+++

## Where to go next

::::{grid} 1 1 2 2

:::{card} Every block
:link: Every MyST block.md
Each block this reader draws, on one page.
:::

:::{card}
:header: **Questions**
:footer: Answered within a day
Ask in the project's forum. Say which version you have.
:::

::::

{button}`Back to the top <#start>` {button}`Every block <Every MyST block.md>`
