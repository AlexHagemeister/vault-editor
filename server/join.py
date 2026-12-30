"""Joining two changes to one page: what someone typed, and what changed in the file meanwhile.

Only changes that plainly don't touch are joined. Everything else is None, and then the person is asked,
since a wrong join is much worse than a question. Works on whole lines, and reads and writes nothing.
"""
import re
from bisect import bisect_left
from collections import Counter

# How many pairs of lines may be compared, which takes well under a second. More is given up.
MOST = 1_000_000
ITEM = re.compile(r'\s*(?:[-*+]|\d+[.)])(?:\s|$)')
HEADING = re.compile(r' {0,3}#{1,6}(?:\s|$)')
FENCE = re.compile(r'\s*(?:(?:[-*+]|\d+[.)])\s+)*(`{3,}|~{3,}|:{3,})(.*)')


def join(began, mine, theirs):
    """`mine` and `theirs` both came from `began`. Gives the text with both changes, and what to change in `mine` to get it:
    [first line, line after the last, new lines], in order. None when the changes touch, or when it isn't plain that they don't."""
    b, m, t = (text.split('\n') for text in (began, mine, theirs))
    out, changes = [], []
    # For the texts b, m, t and the joined one: the lines only one side changed.
    by_me, by_them = [[], [], [], []], [[], [], [], []]
    # What both took out in one place, and what either put in elsewhere. A line in the two was moved by one and taken out by the other.
    gone, added = Counter(), Counter()
    i = j = k = 0
    for i1, j1, k1 in same_lines(b, m, t) + [(len(b), len(m), len(t))]:
        was, my, their = b[i:i1], m[j:j1], t[k:k1]
        if my != was and their != was and my != their:
            return None
        new = their if my == was else my
        if my != their:
            for lines, ends in zip(by_me if their == was else by_them, ((i, i1), (j, j1), (k, k1), (len(out), len(out) + len(new)))):
                lines.append(ends)
            added += Counter(new) - Counter(was)
        else:
            gone += Counter(was) - Counter(my)
        if new != my:
            changes.append([j, j1, new])
        out += new
        if i1 < len(b):
            out.append(b[i1])
        i, j, k = i1 + 1, j1 + 1, k1 + 1
    if any(line.strip() for line in gone.keys() & added.keys()):
        return None
    # Looked at in every text, since a change may open a block around the other one, or close it.
    for lines, me, them in zip((b, m, t, out), by_me, by_them):
        of = pieces(lines)
        if met(of, me) & met(of, them):
            return None
    return '\n'.join(out), changes


def same_lines(b, m, t):
    """The lines that nobody changed, as [(where in b, in m, in t)]. Only those that can't be taken for another one."""
    once = [{line: n for n, line in enumerate(x) if count[line] == 1} for x in (b, m, t) for count in [Counter(x)]]
    sure = [(n, once[1][line], once[2][line]) for line, n in once[0].items() if line in once[1] and line in once[2]]
    for side in (1, 2):  # a line that moved is out of order, and then it doesn't count
        sure = rising(sure, side)
    out, room = [], MOST
    i = j = k = 0
    for end in sure + [(len(b), len(m), len(t))]:
        # Between them, the lines that are there more than once, such as empty ones.
        was, my, their = b[i:end[0]], m[j:end[1]], t[k:end[2]]
        room -= len(was) * ((my != was) * len(my) + (their != was) * len(their))
        if room >= 0:
            mine, theirs = matches(was, my), matches(was, their)
            out += [(i + n, j + mine[n], k + theirs[n]) for n in sorted(mine.keys() & theirs.keys())]
        else:
            room = 0
        if end[0] < len(b):
            out.append(end)
        i, j, k = (n + 1 for n in end)
    return out


def rising(rows, side):
    """The longest run of rows, some left out, in which the numbers at `side` go up."""
    ends, last, before = [], [], []
    for n, row in enumerate(rows):
        at = bisect_left(ends, row[side])
        before.append(last[at - 1] if at else None)
        ends[at:at + 1], last[at:at + 1] = [row[side]], [n]
    out, n = [], last[-1] if last else None
    while n is not None:
        out.append(rows[n])
        n = before[n]
    return out[::-1]


def matches(a, b):
    """Which line of `b` each line of `a` is: {in a: in b}. When a line could as well be another one, as with one of two equal lines
    gone, it is left out. For that, every way to match as many lines as possible counts."""
    if a == b:
        return {n: n for n in range(len(a))}
    after = [[0] * (len(b) + 1)]  # how many lines can match from here to the end
    for line in reversed(a):
        below, row = after[-1], [0]
        for n in range(len(b) - 1, -1, -1):
            row.append(below[n + 1] + 1 if line == b[n] else max(below[n], row[-1]))
        after.append(row[::-1])
    after.reverse()
    most, before, found = after[0][0], [0] * (len(b) + 1), {}
    for i, line in enumerate(a):
        row = [0]
        for j, other in enumerate(b):
            if line == other and before[j] + 1 + after[i + 1][j + 1] == most:
                found.setdefault(before[j], []).append((i, j))
            row.append(before[j] + 1 if line == other else max(before[j + 1], row[-1]))
        before = row
    return dict(some[0] for some in found.values() if len(some) == 1)


def met(of, ranges):
    """The pieces of a page that these ranges of lines are in. A place between two lines of one piece is in it too."""
    found = set()
    for start, end in ranges:
        found.update(of[start:end] if start < end else {of[start - 1]} & {of[start]} if 0 < start < len(of) else ())
    return found - {None}


def pieces(lines):
    """For each line, the number of the piece of the page it is in: the properties, a heading, a paragraph, a table, a list item, or a block
    between fences, with the text right around it. None for an empty line between them."""
    of, start = [None] * len(lines), 0
    if lines[0].lstrip('\ufeff').rstrip() == '---':
        end = next((n for n in range(1, len(lines)) if lines[n].rstrip() == '---'), None)
        if end:
            start = end + 1
            of[:start] = [0] * start
    now, last, kind = 0, None, None
    fences, until = [], None
    for n in range(start, len(lines)):
        line = lines[n]
        fence = FENCE.match(line)
        if until:
            of[n], last = now, n
            if until in line and (until == '-->' or line.count(until) % 2):
                until = None
            continue
        if fences:
            of[n], last = now, n
            # In code nothing else counts than its own end, which has nothing before it or after it.
            top = len(fences) - 1
            end = next((d for d in range(top, -1 if fences[top][0] == ':' else top - 1, -1) if re.match(rf'\s*{fences[d]}{fences[d][0]}*\s*$', line)), None)
            if end is not None:
                del fences[end:]
            elif fence and fences[-1][0] == ':' and (fence[2].strip() or fence[1][0] != ':'):
                fences.append(fence[1])
            continue
        if not line.strip():
            continue
        is_item, is_heading = bool(ITEM.match(line)), bool(HEADING.match(line))
        goes_on = last is not None and (last == n - 1 or (kind == 'item' and re.match(r' {2}|\t', line)))
        if is_item or is_heading or kind == 'heading' or not goes_on:
            now, kind = now + 1, 'item' if is_item else 'heading' if is_heading else 'text'
        else:
            of[last + 1:n] = [now] * (n - last - 1)
        of[n], last = now, n
        if fence and (fence[2].strip() if fence[1][0] == ':' else fence[1][0] == '~' or '`' not in fence[2]):
            fences = [fence[1]]
        elif line.rfind('<!--') > line.rfind('-->'):
            until = '-->'
        else:
            until = next((mark for mark in ('$$', '%%') if line.count(mark) % 2), None)
    return of
