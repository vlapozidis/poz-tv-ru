# POZ-ТВ

A simple TV menu of free Russian-language and Greek channels for Smart TVs. It opens inside the [Media Station X](https://msx.benzac.de/info/) app, with no computer and no server of your own.

- Channels sorted into categories: news, films and series, kids, music, sport and more
- Turkish series and films dubbed in Russian, played from YouTube
- Search with an on-screen Russian or Latin keyboard, and a favourites list saved only on your own TV
- A logo and a short description for every channel, with a flag on channels from Russia and Greece
- What's on now, for channels that have a programme guide, refreshed automatically about once an hour

## Set it up on your TV

1. Install **Media Station X** from your TV's app store.
2. Open it and go to **Settings → Start Parameter → Setup**.
3. Enter `vlapozidis.github.io` and confirm.

After that, just open Media Station X. It has been tested on a Samsung TV.

To take a look from a computer, open the [browser preview](https://msx.benzac.de/?start=menu:https://vlapozidis.github.io/poz-tv-ru/menu.json). Some channels may not play in a browser even though they play on a TV.

## What's inside

| File | What it does |
|---|---|
| `menu.json` | The categories and channels |
| `series/` | The episodes of each series |
| `plugin/` | Search and favourites |
| `logo/` | The channel images |
| `tools/guide.json` | Matches each channel to its programme guide |
| `tools/now.py` | Adds the current and next programme to the menu |
| `.github/workflows/now.yml` | Runs the script every hour and publishes the page |

To change a channel, edit `menu.json`. The page is published again automatically.

The [`msx`](https://github.com/vlapozidis/msx) repo is the starting point: the TV looks there first and is sent here. If this repo is renamed, that one has to be updated too.

## Good to know

- There is no video here, only links to streams that are already on the internet. Most of them come from [iptv-org](https://github.com/iptv-org/iptv).
- The channels and their logos belong to their owners. If something should not be listed, open an [issue](https://github.com/vlapozidis/poz-tv-ru/issues) and it will be removed.
- Free streams change often, so a channel may stop working without notice.
- Programme data comes from [iptvx.one](https://iptvx.one) and [epgshare01.online](https://epgshare01.online).
