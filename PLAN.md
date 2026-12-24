# Super Auto Ito Web — implementation plan

## Reference findings

- The sibling Android app is the rules reference available locally: 32 characters, battle engine, abilities, 6 active characters and 2 reserves, solo rounds and an early LAN implementation.
- The PDF in this folder is an older character sheet. Android definitions take priority for stats and rules.
- GitHub was unreachable from this environment during inspection, so remote updates remain unverified.

## Staged delivery

1. **Web foundation — complete:** TypeScript/Vite app, responsive screens, Portal-inspired main menu, localized text, URLs for screens, card team selection and a basic animated battle.
2. **Rules port — complete:** all 32 Android character definitions and triggers, targeting, pre-battle effects, combat, kill/death resolution, summons, deck effects, reserve/shop flow, bans, rounds and match completion are represented in TypeScript.
3. **Playable solo loop — next:** improve bot strategy, tune round/shop interactions, add replayable seeded matches and validate all ability combinations against Android behavior.
4. **LAN multiplayer:** WebSocket room server, authoritative match sync and reconnect handling, tested on two devices on one network.
5. **Polish and verification:** accessibility, mobile layouts, reduced motion, sound controls and balance review.

## Current implementation status

- The browser starts with 8 dealt characters (6 active, 2 reserve), can rearrange/swap cards, plays rounds, records results, offers a shop card after a loss and finishes by round limit or majority wins/losses.
- Battle data and ability metadata live in `src/game/characters.ts`; the battle rules live in `src/game/battle-engine.ts`; both screens share the card renderer and `CARD_UI` settings.
- Phase 2 was built from the local Android checkout; GitHub changes could not be checked because network DNS was unavailable.
