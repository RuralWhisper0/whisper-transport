# Whisper Transport

[Whisper Transport](https://whispertransport.co.uk/) is a collection of UK transport photos and videos. The [recording map](https://whispertransport.co.uk/map.html) groups recordings by where they were made. The archive also lists uploads that have no confirmed location.

## Run locally

From the repository root, serve the checked-in site with Python 3.11 or newer.

```sh
python3 locations.py
python3 -m http.server 8000 --bind 127.0.0.1 --directory docs
```

Open [localhost:8000](http://localhost:8000/). The pages use plain HTML, CSS and JavaScript. The local site includes a snapshot of the recordings. Video playback, Instagram and detailed street tiles need an internet connection.

## Where to make changes

| Path | Purpose |
| --- | --- |
| `docs/index.html` | Homepage, social links and recommended sites |
| `docs/map.html` | Map, location picker and searchable archive |
| `docs/history.html` | [Release notes](https://whispertransport.co.uk/history.html) |
| `docs/styles/` | Shared site styles and separate map, history and winter styles |
| `docs/scripts/` | Homepage navigation and greeting, video player, map and December decorations |
| `recording-seed.json` | Reviewed locations, recording IDs and location evidence |
| `refresh.py` | YouTube feed, recent uploads and homepage player |
| `recording_map.py` | Archive merge, location matching and map overview |

## Recording updates

The [Pages workflow](.github/workflows/pages.yml) runs on pushes to `main`, on manual runs and at 17 and 47 minutes past each hour. YouTube and GitHub can both delay updates. The homepage and map link directly to Instagram.

The build reads the last published archive before adding uploads. If the archive cannot be read, publication stops to protect earlier recordings. Make location corrections in the seed. The build generates `places.js`, `recording-archive.json`, `map-overview.svg` and `videos.json` under `docs/`. It also replaces the block between the two latest-upload comments in the homepage. The workflow publishes these outputs without committing them.

## Maintenance and releases

Work on a short-lived branch and review the diff before merging to `main`. Use a concise commit subject such as `Fix the map location filter`. Keep formatting changes separate from unrelated features.

Run the checks from the repository root. Node.js is only needed here for the JavaScript syntax check.

```sh
python3 -m unittest discover -s tests
for script in docs/scripts/*.js; do node --check "$script" || exit 1; done
```

Check the homepage, player, recording map and release links at phone and desktop widths. In December, check the footer train and reduced-motion mode.

## Release milestones

Routine maintenance, content updates and seasonal switches keep the current version. Review fixes monthly and publish a patch when there is a useful collection to describe. Ship urgent fixes immediately. Use a minor release for a significant feature and a major release for a redesign or rebuild.

At a milestone, update both footer links, add one dated list to the history page and tag the approved production commit with the same version. Group changes released on the same UK date. Git history records individual changes.

## Location pages

Run `python3 locations.py` before local preview to build the directory and sitemap. The Pages build uses the merged archive instead. Keep generated location HTML out of commits. The links use place names and YouTube IDs, so check existing links before renaming locations.

## Site checks

Pull requests run the Python tests and JavaScript syntax checks. The tests build the location directory in a temporary folder and check links, anchors, page headings, alternative text attributes, iframe titles and sitemap entries.

The separate Site checks workflow checks production daily at 08:23 UTC. It compares the public YouTube feed with recent uploads after a three-hour grace period, checks thumbnails and tries the recommended links. A failure appears in Actions and does not stop publication. Some external sites reject automated requests. Check those links manually before removing them.

Dependabot reviews GitHub Actions monthly. The Leaflet files under `docs/` are vendored separately.

## Recording pages and preview checks

The local build combines the reviewed seed and recent snapshot. Production also keeps previous uploads and publication dates supplied by YouTube. The recording index uses title keywords for transport filters. A mixed recording can appear in two filters. Watch pages rank related recordings by shared location, title words and transport type.

Keep generated `docs/recordings/` and `docs/wt-*.png` out of commits. The manifest uses those PNGs. Only the offline notice is cached, so playback and search require a connection.

Development branches and pull requests run desktop Chromium and mobile-width WebKit against a local build with external requests blocked. The browser log includes DOM readiness, document bytes and axe findings. Serious accessibility issues, horizontal overflow, documents over 600 kB or DOM readiness over four seconds fail the check. The daily live check samples 12 archive embeds. Investigate warnings before changing an entry, as YouTube can restrict automated requests.
