# devosheep.atrcb.app

Devosheep's website: homepage, Privacy Policy, Terms of Use, support and fonts.

- `src/*.md`: legal and support text. Keep in step with `WakeVoW/Resources/Legal/` in the app repo (links here are web links, not `wakevow://`).
- `node build.mjs` renders `src/*.md` into `docs/*.html`. The homepage is `docs/index.html` by hand.
- `npx wrangler deploy` publishes `docs/` to Cloudflare at https://devosheep.atrcb.app (`wrangler.jsonc`, headers in `docs/_headers`).
- GitHub Pages also serves `docs/` at https://atrcb-git.github.io/devosheep-legal/ so links in older app builds keep working.
