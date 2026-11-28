# Lanternfall

A pixel-art fantasy adventure to play with your kids. One to four heroes set out across the land of
Aldermere to find the four Ember Shards (Courage, Wisdom, Kindness and Hope) and relight the
Dawnlantern before the purple Gloam swallows everything.

![Playing Lanternfall in the Sleeping Griffin tavern](docs/play.png)

## How it plays

- **Make your heroes.** Choose a name, he or she, a race (human, elf, orc, dwarf or banshee), a class
  (knight, mage, healer, witch, paladin, rogue or archer), hair and colour.
- **Take turns.** Each hero picks one of the suggested actions or types anything they like. When
  something is risky you roll a die, and your stats, powers and items change the odds.
- **Fights and danger.** Enemies hit back. Healing potions, powers and smart thinking keep you going,
  and there's always a clever or kind way out of a fight too.
- **A living world.** There are 8 regions and more than 25 places, each with its own animated isometric
  scene, music and sound. Characters talk with voices, and the story can be read aloud.
- **The world map.** Press **M** to see where you are, where you came from, the route you've walked,
  and map notes for the shards, items, people and dangers you've heard about.

![The world map of Aldermere](docs/map.png)

## Two ways to play

| | **Storybook** | **Claude Dungeon Master** |
|---|---|---|
| Story | A hand-written campaign through all 8 regions | Claude makes up the story as you go and reacts to anything you type |
| Needs | Nothing, works offline | A Claude Pro/Max subscription with [Claude Code](https://claude.com/claude-code) installed, **or** a Claude API key |
| Good for | Younger kids, quick sessions | Older kids, wild ideas |

You set up the Claude Dungeon Master in **Settings**, where you pick your subscription or paste an API
key. You can also choose the model and how quick or thoughtful its replies are.

## Running it

Lanternfall is plain HTML, CSS and JavaScript with no build step and no installs. It comes with a tiny
PowerShell web server for Windows.

**Windows:** double-click **`Play Lanternfall.bat`**. It starts the server and opens the game full-screen
in Microsoft Edge. Run `tools\make-shortcut.ps1` if you want a desktop shortcut.

**Or by hand:**

```powershell
powershell -ExecutionPolicy Bypass -File server.ps1
```

Then open http://localhost:8642/ in any modern browser. The server only listens on your own computer.

Save games and settings (including any API key) are stored in the `saves/` folder next to the game.
That folder is git-ignored, so it never ends up in the repo.

## Project layout

```
index.html, css/        the page and its styles (a 1920x1080 stage scaled to fit the screen)
js/main.js              start-up, title screen, test hooks (?test=...)
js/ui/                  play screen, character creator, settings, world map, voices
js/game/                rules, game state, the Claude DM prompt and client
js/game/campaign/       the Storybook campaign, one file per region
js/pixel/               the pixel-art renderer, sprites, palettes and every location map
js/pixel/maps/          one isometric map per location, plus the "on the road" maps
js/audio/               music (generated), ambience and sound effects
js/data/world.js        regions, locations and roads
assets/map/             the baked high-detail world map
tools/                  screenshots, map baking and test pages
server.ps1              the local web server (also bridges to Claude Code)
```

## Handy tools

- `tools\bake-map.ps1` repaints the detailed world map (`assets/map/aldermere.png`) from
  `js/pixel/overworld-hd.js`. Run it again after you move places around in `js/data/world.js`.
- `http://localhost:8642/?test=story` plays thousands of automated Storybook turns and reports any
  problems in the browser console.
- `http://localhost:8642/?test=map` opens the world map with a sample route and notes.
- `tools\shot.ps1` and `tools\shot-url.ps1` take headless screenshots of a page or of the running game.
