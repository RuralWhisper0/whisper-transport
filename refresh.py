import json
import os
import re
from pathlib import Path
from urllib.error import HTTPError
from urllib.request import urlopen
from xml.etree import ElementTree
from recording_map import build, seed_data, write

def latest_uploads(url):
    with urlopen(url, timeout=30) as response:
        feed = ElementTree.parse(response)
    ns = {'a': 'http://www.w3.org/2005/Atom', 'yt': 'http://www.youtube.com/xml/schemas/2015'}
    videos = []
    for entry in feed.findall('a:entry', ns):
        video_id = entry.findtext('yt:videoId', '', ns)
        title = entry.findtext('a:title', '', ns)
        if re.fullmatch(r'[A-Za-z0-9_-]{11}', video_id) and title:
            videos.append({'id': video_id, 'title': title})
    if not videos:
        raise ValueError('No uploads returned')
    return videos

def main():
    docs = Path('docs')
    seed = seed_data()
    event = os.getenv('GITHUB_EVENT_NAME')
    base_url = os.getenv('WHISPER_ARCHIVE_URL','https://whispertransport.co.uk/recording-archive.json')
    try:
        with urlopen(base_url, timeout=20) as response:
            previous = json.load(response)
    except HTTPError as exc:
        # Only the first push is allowed to bootstrap from the checked-in archive.
        if os.getenv('WHISPER_MAP_BOOTSTRAP') == '1' and event == 'push' and exc.code == 404:
            previous = seed
        else:
            raise
    channel = 'UC1sABE0unEztmS1wIwZIRFg'
    videos = latest_uploads(os.getenv('WHISPER_FEED_URL','https://www.youtube.com/feeds/videos.xml?channel_id=' + channel))
    data = build(seed, previous, videos)
    write(data,docs)
    (docs/'videos.json').write_text(json.dumps(videos, ensure_ascii=False, indent=2)+'\n',encoding='utf-8')

if __name__=='__main__':
    main()
