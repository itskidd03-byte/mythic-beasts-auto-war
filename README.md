# Mythic Beasts: Auto War

A 3D fantasy auto-battler that runs in the browser. Build a warband from 300 original species, each with three evolution stages: 900 collectible forms with their own names, models, roles, abilities and animations.

**Play:** https://itskidd03-byte.github.io/mythic-beasts-auto-war/

## Features

- 300 species across Orcs, Elves, Demons, Phantoms, Dragons and Golems, each evolving through Stage I → II → III.
- Grand Codex with 3D previews of all three forms of every species, stats, abilities, lore and evolution requirements.
- Campaign through six realms, Endless mode, and an online Arena (Supabase).
- Procedural low-poly 3D models and animations built with Three.js.

## Development

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # typecheck + production build in dist/
```

Copy `.env.example` to `.env.local` and add your Supabase URL and publishable key to enable the online Arena locally. On GitHub, the same values are read from the repository Actions variables `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.

Pushes to `main` deploy the game to GitHub Pages with `.github/workflows/pages.yml`.
