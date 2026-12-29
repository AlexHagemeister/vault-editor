# Every MyST block

Each block that the reader draws, with made-up words in it. The [guide](<Lantern guide.md>) uses them the way a real page would.

## Notes

:::{note}
A note with a [link](#pictures), `code` and a list:

- one
- two
:::

:::{tip}
A tip.
:::

:::{hint} With its own title
A hint.
:::

:::{important}
Something important.
:::

:::{attention}
**Look here**

The first line is all bold, so it is the title.
:::

:::{caution}
Take care.
:::

:::{warning}
A warning.
:::

:::{danger}
Danger.
:::

:::{error}
An error.
:::

:::{seealso}
The [guide](<Lantern guide.md>).
:::

:::{admonition} Words of your own
:class: tip
An admonition takes its look from its class.
:::

:::{note} This one folds
:class: dropdown
What was folded away.
:::

:::{admonition} Without its icon
:icon: false
The icon is off.
:::

````{important}
```{note}
A note in another.
```
````

(pictures)=
## Pictures

:::{image} pictures/sizes.svg
:alt: Four bars, each shorter than the last
:width: 200px
:::

:::{figure} pictures/flow.svg
:label: fig:flow

A picture with a caption.

A caption may go on, with a second paragraph.
:::

::::{figure}
:label: fig:two

![The way](pictures/flow.svg)
![The sizes](pictures/sizes.svg)

Two pictures in one figure. {ref}`fig:two-b` is the second.
::::

:::{figure} #chart-cell
:label: fig:cell

What a notebook made, which this reader doesn't run.
:::

:::{figure} pictures/missing.png
A picture that isn't there.
:::

## Tables

```{table} A caption, then a table
---
name: tab:plain
align: center
---
| Left | Right |
|:---|---:|
| a | 1 |
| b | 2 |
```

:::{table} pictures/sizes.svg
:label: tab:picture
:width: 50%

A table that is a picture.
:::

:::{csv-table} From commas
:header: "Name", "Size", "Words"

"Oak", 20, "tall, and slow"
"Birch", 12, "pale"
:::

## References

{ref}`fig:flow`, {numref}`fig:two`, {ref}`the notebook's figure <fig:cell>`, [](#tab:plain), [Table {number}, "{name}"](#tab:picture), [](#pictures), [](<Lantern guide.md>), {doc}`Lantern guide`, {eq}`area` and {ref}`nothing-here`.

{abbr}`MyST (Markedly Structured Text)`, {term}`snapshot`, H{sub}`2`O, x{sup}`2`, {kbd}`Esc`, {math}`a^2 + b^2`, {button}`A button <#pictures>`, {button}`One that leads nowhere`.

(points)=
- A list with a label
- which is [here](#points)

```{math}
:label: area
A = \pi r^2
```

## Boxes

:::{dropdown} Closed until it is clicked
:open: false

Inside a dropdown.
:::

:::{dropdown} Open from the start
:open:

Inside an open one.
:::

`````{tab-set}
````{tab-item} One
The first tab, with a note in it:

```{note}
In a tab.
```
````

````{tab-item} Two
:selected:

The second tab, which is open at first.

| a | b |
|---|---|
| 1 | 2 |
````
`````

:::::{grid} 1 2 3 3

::::{card} One
A card.
::::

::::{card} Two
Head
^^^
A header and a footer, as Sphinx writes them.
+++
Foot
::::

::::{card}
A card without a title.
::::

::::{grid-item}
Words in a grid, without a box.
::::
:::::

:::{aside}
Something on the side.
:::

:::{margin} In the margin
Another name for the same.
:::

% Not shown.

+++ { "part": "end" }

## In a list and a quote

1. First, a note:

   :::{tip}
   In a list.
   :::

2. Then the rest.

> :::{note}
> In a quote.
> :::

## Blocks it doesn't know

:::{timeline} Of the project
:order: newest

What is in it **shows** as usual.
:::

```{mermaid}
flowchart LR
  A --> B
```

```{code-block} python
:caption: Code with a caption
print("hello")
```
