# Whisper Transport
Upload the extracted files, including .github/workflows/pages.yml, to the main branch of a public GitHub repository. In Settings → Pages, select GitHub Actions as the source. Under Actions, select Publish Whisper Transport and run it once. GitHub displays the address in Settings → Pages after deployment.
The scheduled workflow refreshes public YouTube uploads approximately every 30 minutes. Instagram uses its public profile and post embeds.

## Publishing site changes

Review proposed changes in chat. Once Josh approves publication, update the site on `main` with the footer version and release notes. GitHub Pages publishes the release.

## Recording map
The checked-in archive and curated approximate locations are in `recording-seed.json`. The workflow merges new YouTube uploads into the last published archive; it rebuilds the interactive map data and homepage SVG together. A conservative match only adds a pin on a clear filming location in the title at a known place. Other uploads remain searchable as Location pending. Update the seed for reviewed locations. If the previous deployed archive is unavailable, subsequent releases fail instead of dropping newer recordings.
