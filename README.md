# Numbers Kingdom 🏰

[Play Numbers Kingdom](https://leokomami.github.io/numbers-kingdom/)

A counting game for young children, with the same profiles, fantasy animals and crowns as ABC Kingdom, Alefbet Kingdom and Multiplication Kingdom. Play on a tablet or computer. Phones show a notice in Hebrew. Hebrew is the default language. English and German are available on the welcome screen and the board.

## Play

Choose a number from 0 through 10. Each tile has three levels, each with three short rounds.

1. **Counting** · Match the numeral, tap each picture once and pick the total. An empty tray stands for zero.
2. **Addition** · Count two groups together.
3. **Subtraction** · Count the pictures left after some are crossed out.

Tap pictures to mark the count. Mistakes cost nothing and there is no timer. The die starts a mixed practice round within five.

The first win on each level earns a new animal and 10, 20 or 30 points respectively. Replays and mixed practice earn no additional rewards. Finish counting on all eleven tiles to earn a crown. Keep playing or start a fresh board with the accumulated crowns and points.

## Run locally

Open `index.html` directly, or run `npx http-server . -p 8080` in this folder and visit [localhost](http://localhost:8080/) to test offline support. There is no build step. The game saves progress in this browser under `numbers_kingdom_v1`. No login or analytics are required.

## Development

- `questions.js` generates lessons and answer choices. Run `node --test tests/questions.test.cjs` to check the arithmetic.
- `game.js` runs the board, profiles and lessons. `translations.js` holds the three dictionaries.
- `sw.js` caches local game assets. Bump the cache version when shipping changes.
- The included GitHub Pages workflow deploys pushes to `main`.

MIT License · A KONAMI APP
