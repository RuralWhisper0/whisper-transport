"""Check the public website independently of the Pages deployment."""

import json
from datetime import datetime, timedelta, timezone
from html.parser import HTMLParser
from urllib.error import HTTPError
from urllib.request import Request, urlopen
from xml.etree import ElementTree

from locations import SITE
from refresh import CHANNEL_FEED, PLAYLIST_FEED


class Recommendations(HTMLParser):
    def __init__(self):
        super().__init__()
        self.links = []
        self.in_list = False

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == 'ul' and attrs.get('class') == 'site-links':
            self.in_list = True
        if tag == 'a' and self.in_list:
            self.links.append(attrs['href'])

    def handle_endtag(self, tag):
        if tag == 'ul':
            self.in_list = False


def missing_uploads(feed, videos, now):
    """Allow for publication delays without requiring a regular upload schedule."""
    seen = {v['id'] for v in videos}
    missing = []
    entries = feed.findall('{*}entry')
    if not entries:
        raise ValueError('No YouTube entries to compare')
    for entry in entries[:15]:
        video_id = entry.findtext('{*}videoId')
        published = datetime.fromisoformat(entry.findtext('{*}published').replace('Z', '+00:00'))
        if video_id not in seen and now - published > timedelta(hours=3):
            missing.append(video_id)
    return missing


def get(url, size=2_000_000):
    request = Request(url, headers={'User-Agent': 'WhisperTransport-LinkCheck/1.0 (+' + SITE + ')'})
    with urlopen(request, timeout=12) as response:
        return response.read(size)


def check_recommendation(url, issues):
    if not url.startswith('https://'):
        issues.append(f'Unexpected link: {url}')
        return
    try:
        get(url, 1)
    except OSError as error:
        # This homepage repeatedly rejects the GitHub runner's request.
        # Keep the result visible without treating it as a confirmed outage.
        if (url == 'https://www.realtimetrains.co.uk/' and
                isinstance(error, HTTPError) and error.code == 400):
            print(f'::warning title=Realtime Trains link unverified::{url} returned HTTP 400 to the automated check. Check in a browser.')
            return
        issues.append(f'Check {url} manually: {error}')


def check_uploads(videos, issues):
    temporary = []
    for url in (CHANNEL_FEED, PLAYLIST_FEED):
        try:
            feed = ElementTree.fromstring(get(url))
            missing = missing_uploads(feed, videos, datetime.now(timezone.utc))
        except HTTPError as error:
            if error.code in (502, 503, 504):
                temporary.append(str(error.code))
                continue
            issues.append(f'Could not check the YouTube feed: {error}')
            return
        except (OSError, ValueError, ElementTree.ParseError) as error:
            issues.append(f'Could not check the YouTube feed: {error}')
            return
        issues.extend(f'YouTube upload missing after three hours: {video}' for video in missing)
        return
    codes = ', '.join(temporary)
    print(f'::warning title=YouTube freshness unverified::Both YouTube feeds returned temporary errors ({codes}). Upload freshness could not be verified on this run.')


def main():
    videos = json.loads(get(SITE + '/videos.json'))
    if not videos:
        raise ValueError('The public upload list is empty')
    page = get(SITE + '/').decode()
    issues = []
    if '/embed/' + videos[0]['id'] not in page:
        issues.append('The homepage and upload list disagree')
    check_uploads(videos, issues)
    links = Recommendations()
    links.feed(page)
    if not links.links:
        issues.append('No recommended sites found')
    for url in links.links:
        check_recommendation(url, issues)
    for video in videos:
        url = f"https://i.ytimg.com/vi/{video['id']}/mqdefault.jpg"
        try:
            if not get(url, 3).startswith(bytes.fromhex('ffd8')):
                issues.append(f'Unexpected thumbnail response: {url}')
        except OSError as error:
            issues.append(f'Check thumbnail {url}: {error}')
    # Rotate through the archive without making hundreds of requests every day.
    ids = sorted(json.loads(get(SITE + '/recording-archive.json'))['archive'])
    offset = datetime.now(timezone.utc).toordinal() * 12
    for index in range(min(12, len(ids))):
        video = ids[(offset + index) % len(ids)]
        try:
            result = json.loads(get('https://www.youtube.com/oembed?format=json&url=https%3A%2F%2Fwww.youtube.com%2Fwatch%3Fv%3D' + video))
            if not result.get('title'):
                issues.append(f'Missing embed title for {video}')
        except (OSError, ValueError) as error:
            issues.append(f'Check availability or embed permissions for {video}: {error}')
    for issue in issues:
        print(issue)
    if issues:
        raise SystemExit(1)


if __name__ == '__main__':
    main()
