# Whisper Transport

[Whisper Transport](https://whispertransport.co.uk/) is Josh’s collection of UK transport photos and videos. The [recording map](https://whispertransport.co.uk/map.html) groups recordings by where they were made. The archive also lists uploads that have no confirmed location.

## Run locally

From the repository root, serve the checked-in site with Python 3.11 or newer.

```sh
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

The [Pages workflow](.github/workflows/pages.yml) runs on pushes to `main`, on manual runs and at 17 and 47 minutes past each hour. YouTube and GitHub can both delay updates. Instagram supplies its own profile embed.

The build reads the last published archive before adding uploads. If the archive cannot be read, publication stops to protect earlier recordings. Make location corrections in the seed. The build generates `places.js`, `recording-archive.json`, `map-overview.svg` and `videos.json` under `docs/`. It also replaces the block between the two latest-upload comments in the homepage. The workflow publishes these outputs without committing them.

## Maintenance and releases

Work on a short-lived branch and review the diff before merging to `main`. Use a concise commit subject such as `Fix the map location filter`. Keep formatting changes separate from unrelated features.

Run the checks from the repository root. Node.js is only needed here for the JavaScript syntax check.

```sh
python3 -m unittest discover -s tests
for script in docs/scripts/*.js; do node --check "$script" || exit 1; done
```

Check the homepage, player, recording map and release links at phone and desktop widths. In December, check the footer train and reduced-motion mode.

Use one version per UK calendar day. On the first release of the day, update both footer links and add a dated section to the history page. Append later changes to that list. Scheduled recording updates do not change the version.
