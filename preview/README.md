# Development preview

Connect a separate Cloudflare Worker named `whisper-transport-dev` to this repository. In its Git build settings, choose `development/preview` as the production branch for **this Worker**, disable builds for other branches, use the repository root, set the build command to `python3 locations.py`, and deploy with `npx wrangler deploy`. Keep the workers.dev address separate from the live GitHub Pages domain.

In the Worker's Settings → Variables and Secrets, add a secret named `PREVIEW_PASSWORD`, enter a random password from your password manager and deploy. Use the username `preview`. With no secret configured the Worker returns 503. A signed-out request to a page or an image should return 401. Authenticated missing paths should show the railway 404 board.

Push changes to this branch to update the preview. Bring only approved site changes to main. This protects the hosted preview. Use a private repository if unpublished source or media must also be confidential.
