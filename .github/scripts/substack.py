"""Fetch the latest Substack posts into _data/substack.json.

Runs in GitHub Actions (see .github/workflows/substack.yml).
Reads the Substack link from _data/profile.yml (links.substack, or substack_feed if set).
"""
import html, json, re, sys, urllib.request, xml.etree.ElementTree as ET
from email.utils import parsedate_to_datetime

UA = {"User-Agent": "Mozilla/5.0 (personal-site feed fetcher)"}


def get(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=30) as r:
        return r.read()


def profile_value(key):
    text = open("_data/profile.yml", encoding="utf-8").read()
    m = re.search(r'^\s*' + key + r':\s*"([^"]*)"', text, re.M)
    return m.group(1).strip() if m else ""


def feed_url():
    feed = profile_value("substack_feed")
    if feed:
        return feed
    link = profile_value("substack")
    m = re.search(r"https?://([\w-]+)\.substack\.com", link)
    if m and m.group(1) != "www":
        return f"https://{m.group(1)}.substack.com/feed"
    m = re.search(r"substack\.com/@([\w.-]+)", link)
    if not m:
        sys.exit("No Substack link in _data/profile.yml")
    handle = m.group(1)
    # Most people's publication lives at <handle>.substack.com: try that first.
    guess = f"https://{handle}.substack.com/feed"
    try:
        get(guess)
        return guess
    except Exception as e:
        print(f"{guess} not usable ({e}); asking the Substack profile API")
    data = json.loads(get(f"https://substack.com/api/v1/user/{handle}/public_profile"))
    pub = data.get("primaryPublication") or {}
    if not pub:
        for pu in data.get("publicationUsers") or []:
            if pu.get("publication"):
                pub = pu["publication"]
                break
    if pub.get("custom_domain"):
        return f"https://{pub['custom_domain']}/feed"
    if pub.get("subdomain"):
        return f"https://{pub['subdomain']}.substack.com/feed"
    sys.exit(f"Could not find a publication for @{handle}")


def main():
    url = feed_url()
    print("feed:", url)
    root = ET.fromstring(get(url))
    posts = []
    for item in root.iter("item"):
        title = html.unescape(item.findtext("title") or "").strip()
        link = (item.findtext("link") or "").strip()
        desc = html.unescape(re.sub(r"<[^>]+>", "", html.unescape(item.findtext("description") or ""))).strip()
        try:
            date = parsedate_to_datetime(item.findtext("pubDate")).strftime("%Y-%m-%d")
        except Exception:
            date = ""
        if title and link:
            posts.append({"title": title, "url": link, "date": date, "summary": desc[:300]})
    posts.sort(key=lambda p: p["date"], reverse=True)
    with open("_data/substack.json", "w", encoding="utf-8") as f:
        json.dump(posts, f, ensure_ascii=False, indent=2)
        f.write("\n")
    print(f"saved {len(posts)} posts")


main()
