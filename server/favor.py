"""The card that asks for a star or a coffee, once someone has used the reader for a while.

It sends nothing. favor.json in the reader's own folder keeps the days a page was read until the card
first comes up, and when it may come back. Everything about it is here, in favor.js, and under #favor in style.css.
"""
import datetime, json, os

import vault
from vault import Refused, launch, read

LINKS = {'star': 'https://github.com/AlexHagemeister/vault-editor', 'coffee': 'https://ko-fi.com/V1N723QW1K'}
# It asks people who already like the reader: after this many different days of reading. Then the days until it asks again.
DAYS, SNOOZE = 10, 14
CARD = ('<aside id=favor aria-label="A small favor" hidden><p><b>Enjoying Vault Editor?</b> A star helps other people find it.</p>'
        '<div><button class=main data-do=star>Star on GitHub</button><button data-do=coffee>Buy me a coffee</button></div>'
        '<div><button class=quiet data-do=snooze>Snooze</button><button class=quiet data-do=never>Shut up forever</button></div>'
        '<p class=note role=status></p></aside>')


def _kept():
    try:
        kept = json.loads(read(os.path.join(vault.HOME, 'favor.json')))
    except FileNotFoundError:
        return {}
    except (OSError, ValueError):
        return {'never': True}  # someone may have said so
    return kept if isinstance(kept, dict) else {'never': True}


def _keep(kept):
    os.makedirs(vault.HOME, mode=0o700, exist_ok=True)
    part = os.path.join(vault.HOME, 'favor.json.new')
    vault.write(part, json.dumps(kept).encode(), 'wb')
    os.replace(part, os.path.join(vault.HOME, 'favor.json'))


def card(today=None):
    """What to add to a page that is being read: the card when it is time to ask, or nothing."""
    today = (today or datetime.date.today()).isoformat()
    try:
        with vault.SAVING:
            kept = _kept()
            if kept.get('never'):
                return ''
            if 'after' in kept:
                return CARD if today >= str(kept['after']) else ''
            days = kept.get('days')
            days = days if isinstance(days, list) else []
            if today not in days:
                days = days + [today]
                _keep({'after': today} if len(days) >= DAYS else {'days': days})
            return CARD if len(days) >= DAYS else ''
    except OSError:
        return ''  # a page is never held up by this


def answer(what, today=None):
    """What someone pressed on the card, or `seen` when it is about to come up. Then the answer is whether it still may:
    another tab may have settled it. Coming up counts as a snooze, so it doesn't follow anyone from page to page."""
    if what not in ('seen', 'star', 'coffee', 'snooze', 'never'):
        raise Refused(400, 'That wasn\u2019t an answer.')
    if what in LINKS:
        launch(LINKS[what])
    with vault.SAVING:
        kept, today = _kept(), today or datetime.date.today()
        if what in ('star', 'coffee', 'never'):
            _keep({'never': True})
        elif kept.get('never') or what == 'seen' and today.isoformat() < str(kept.get('after', '9')):
            return False
        else:
            _keep({'after': (today + datetime.timedelta(SNOOZE)).isoformat()})
        return True
