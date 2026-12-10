"""Update the featured embed at build time using Instagram Login."""
import json
import os
import re
from datetime import datetime
from pathlib import Path
from urllib.error import URLError
from urllib.request import Request, urlopen

API = "https://graph.instagram.com/v25.0"
PREVIOUS = "https://whispertransport.co.uk/featured-instagram.json"
POST = re.compile(r"https://www\.instagram\.com/(?:p|reel)/[A-Za-z0-9_-]+/")


def read_json(url, token=None):
    headers = {"Authorization": f"Bearer {token}"} if token else {}
    with urlopen(Request(url, headers=headers), timeout=20) as response:
        return json.load(response)


def permalink(value):
    if not isinstance(value, str) or not POST.fullmatch(value.rstrip("/") + "/"):
        raise ValueError("Unexpected Instagram permalink")
    return value.rstrip("/") + "/"


def latest(token):
    account = read_json(f"{API}/me?fields=user_id,username", token)
    if account["username"].lower() != "whisper_transport":
        raise ValueError("The token belongs to a different Instagram profile")
    user_id = str(account["user_id"])
    if not user_id.isdecimal():
        raise ValueError("Invalid Instagram account ID")
    media = read_json(f"{API}/{user_id}/media?fields=permalink,timestamp&limit=25", token)
    newest = max(media["data"], key=lambda item: datetime.fromisoformat(item["timestamp"]))
    return permalink(newest["permalink"])


def main():
    token = os.getenv("INSTAGRAM_ACCESS_TOKEN")
    if not token:
        print("Instagram sync awaits the INSTAGRAM_ACCESS_TOKEN repository secret.")
        return
    try:
        post = latest(token)
    except (OSError, URLError, ValueError, TypeError, KeyError) as error:
        print(f"::warning::Instagram sync failed ({type(error).__name__}). Check the token and account. Reusing the last published post.")
        post = permalink(read_json(PREVIOUS)["permalink"])

    index = Path("docs/index.html")
    html = index.read_text()
    pattern = r'(<article id="featured-instagram">.*?</article>)'
    def update_card(match):
        card, changes = POST.subn(post, match.group())
        if changes != 2:
            raise ValueError("Expected both an Instagram embed and a post link")
        return card
    html, count = re.subn(pattern, update_card, html, flags=re.S)
    if count != 1:
        raise ValueError("Missing featured Instagram card")
    index.write_text(html)
    Path("docs/featured-instagram.json").write_text(json.dumps({"permalink": post}) + "\n")


if __name__ == "__main__":
    main()
