"""LaTeX to MathML, which browsers draw by themselves. Uses the copy of latex2mathml beside this file."""
import html, re

from latex2mathml.converter import convert_to_element

TAGS = set('math mrow mi mn mo ms mtext mspace mfrac msqrt mroot mstyle msub msup msubsup munder mover munderover '
           'mmultiscripts mprescripts none mtable mtr mtd mpadded mphantom menclose merror'.split())
ATTRS = set('display displaystyle scriptlevel mathvariant stretchy fence separator form lspace rspace minsize maxsize largeop '
            'movablelimits symmetric accent accentunder linethickness width height depth voffset columnalign rowspacing '
            'columnspacing rowlines columnlines notation mathcolor mathbackground'.split())
SIZES = ('width', 'height', 'depth', 'voffset', 'lspace', 'rspace', 'minsize', 'maxsize', 'linethickness', 'rowspacing', 'columnspacing')
LONGEST = 5000
# A few lines of commands that use each other can stand for gigabytes.
NEW_COMMANDS = re.compile(r'\\(?:newcommand|newenvironment|def|DeclareMathOperator)')
MOST_EM = 20  # a larger size could cover the page


class CannotDraw(Exception):
    pass


def rebuilt(e):
    """An element as HTML, with only the tags and attributes a formula needs."""
    inside = html.escape(html.unescape(e.text or ''), quote=False) + ''.join(
        rebuilt(child) + html.escape(html.unescape(child.tail or ''), quote=False) for child in e)
    if e.tag not in TAGS:
        return inside
    kept = ''.join(f' {k}="{html.escape(v)}"' for k, v in e.items() if k in ATTRS and not re.search(r'[:(;]', v)
                   and all(float(n) <= MOST_EM for n in re.findall(r'\d+(?:\.\d+)?', v if k in SIZES else '')))
    return f'<{e.tag}{kept}>{inside}</{e.tag}>'


def undrawn(latex, why):
    return f'<code title="This formula can\u2019t be drawn: {html.escape(str(why))}">{html.escape(latex)}</code>'


def to_mathml(latex, is_block):
    """A formula as MathML, or its LaTeX as code when it can't be read."""
    try:
        if len(latex) > LONGEST:
            raise CannotDraw('it is too long')
        if NEW_COMMANDS.search(latex):
            raise CannotDraw('it defines its own commands')
        shown = rebuilt(convert_to_element(latex.strip(), display='block' if is_block else 'inline'))
        unknown = re.search(r'>(\\[A-Za-z]+)<', shown)
        if unknown:
            raise CannotDraw(f'{unknown[1]} isn\u2019t known')
    except CannotDraw as err:
        shown = undrawn(latex, err)
    except Exception as err:  # the library raises many kinds for a slip in a formula, and one slip shouldn't hide the page
        why = re.sub(r'(?<=[a-z])(?=[A-Z])', ' ', type(err).__name__.replace('Error', '')).lower()
        shown = undrawn(latex, why)
    return shown
