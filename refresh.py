import json
import re
from pathlib import Path
from urllib.request import urlopen
from xml.etree import ElementTree

channel = 'UC1sABE0unEztmS1wIwZIRFg'
with urlopen('https://www.youtube.com/feeds/videos.xml?channel_id=' + channel, timeout=30) as response:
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
Path('docs/videos.json').write_text(json.dumps(videos, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
