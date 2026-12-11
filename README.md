# Minesweeper 2000

Source for [minesweeper2000.com](https://www.minesweeper2000.com): a 9×9, 10-mine Minesweeper where clicking a mine costs **+10 seconds** instead of ending the game, and every board is a shareable link.

## Run it

```bash
npm install
cp .env.example .env.local   # optional: Supabase keys for accounts and coins
npm run dev                  # http://localhost:3000
npm test                     # game engine tests
npm run lint && npm run typecheck && npm run build
```

Without Supabase keys the game works fully offline as a guest; accounts and coins simply turn off.

## How it works

- `/` is the **daily puzzle**: one board per day, the same for everyone, rolling over at midnight US Pacific (`lib/daily.ts`). Results, streaks and time history are kept in the browser, and in `sweeper_daily_results` for signed-in players (written only by the `record_daily()` RPC). Free play lives at `/play`.
- `lib/game.ts` is the whole rules engine: pure functions, no React, unit-tested in `lib/game.test.ts`.
- URLs encode the board: `/<rows><cols><mines><two chars per mine>[T<seconds>]`, all base62. Example: `/99A030C0D0G0K0S0W0Z0r12`. A `T…` suffix is a challenge time. Links from v1 still work.
- `components/Minesweeper.tsx` holds game state; moves return a new state plus events (sound, win), and side effects run once per move.
- `hooks/useSweeperUser.ts` handles the guest profile (stored in the browser), Google sign-in and coins via Supabase (`sweeper_users`, `game_history`).

## Controls

| Action | Mouse | Touch | Keyboard |
| --- | --- | --- | --- |
| Reveal | Left click | Tap | Enter / Space |
| Flag | Right click or hold | Long-press | F |
| Chord (open around a satisfied number) | Click the number | Tap the number | Enter on the number |
| Move | | | Arrow keys |
