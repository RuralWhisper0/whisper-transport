"""Build the optional homepage photo trail from the owner's Instagram account."""
import json
import os
from html import escape
from pathlib import Path
from urllib.error import URLError
from urllib.parse import urlencode, urlsplit
from urllib.request import Request, urlopen

START = '<!-- instagram-photos -->'
END = '<!-- /instagram-photos -->'
ACCOUNT = 'whisper_transport'
API = 'https://graph.instagram.com'
PROFILE = 'https://www.instagram.com/whisper_transport/'


def request_json(path, fields, token, **params):
    query = urlencode({'fields': fields, **params})
    req = Request(f'{API}/{path}?{query}', headers={'Authorization': f'Bearer {token}'})
    with urlopen(req, timeout=15) as response:
        return json.load(response)


def photo_cards(token):
    account = request_json('me', 'user_id,username', token)
    if account.get('username', '').lower() != ACCOUNT or not str(account.get('user_id', '')).isdigit():
        raise ValueError('Unexpected Instagram account')
    path = f"{account['user_id']}/media"
    cards = []
    params = {'limit': 25}
    for _ in range(4):
        page = request_json(path, 'media_type,media_url,caption,permalink,children{media_type,media_url}', token, **params)
        for post in page['data']:
            photos = post.get('children', {}).get('data', []) if post['media_type'] == 'CAROUSEL_ALBUM' else [post]
            image = next((p.get('media_url') for p in photos if p.get('media_type') == 'IMAGE'), None)
            link = post.get('permalink', '')
            if not image or urlsplit(image).scheme != 'https' or urlsplit(link).hostname not in ('instagram.com', 'www.instagram.com') or urlsplit(link).scheme != 'https':
                continue
            caption = escape(post.get('caption') or '')
            words = f'<span class="ig-caption">{caption}</span>' if caption else ''
            alt = '' if caption else 'Open photo on Instagram'
            cards.append(f'<li><a class="ticket" href="{escape(link, quote=True)}"><img loading="lazy" src="{escape(image, quote=True)}" alt="{alt}">{words}</a></li>')
            if len(cards) == 3:
                return cards
        paging = page.get('paging', {})
        after = paging.get('cursors', {}).get('after')
        if not paging.get('next') or not after:
            break
        params['after'] = after
    return cards


def main():
    token = os.environ.get('INSTAGRAM_ACCESS_TOKEN')
    if not token:
        print('Instagram account is not connected. Using the selected photo gallery.')
        return
    page = Path('docs/index.html')
    html = page.read_text()
    before, start, tail = html.partition(START)
    _, end, after = tail.partition(END)
    if not start or not end:
        raise ValueError('Missing Instagram gallery markers')
    try:
        cards = photo_cards(token)
    except (URLError, ValueError, KeyError, TypeError, TimeoutError):
        # Avoid logging API responses or request URLs containing sensitive data.
        print('::warning::Instagram refresh unavailable. Showing the profile link.')
        cards = []
    gallery = '<ol class="trail photos">' + '\n'.join(cards) + '</ol>' if cards else ''
    page.write_text(before + start + gallery + end + after)
    print(f'Instagram photos published: {len(cards)}')


if __name__ == '__main__':
    main()
