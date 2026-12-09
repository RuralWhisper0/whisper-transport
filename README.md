# Whisper Transport
Upload the extracted files, including .github/workflows/pages.yml, to the main branch of a public GitHub repository. In Settings → Pages, select GitHub Actions as the source. Under Actions, select Publish Whisper Transport and run it once. GitHub displays the address in Settings → Pages after deployment.
The scheduled workflow refreshes public YouTube uploads approximately every 30 minutes. Instagram uses its public profile and post embeds.

## Publishing site changes

Commit site changes to `dev` first. Open a pull request from `dev` into `main` so Josh can review the changes. For a release, update the footer version and its entry in the version history on `dev`. Merge into `main` once Josh approves publication. GitHub Pages then publishes the release.
