# millynotes site

React + Vite site that renders the Obsidian vault in `../millynotes vault` at
[notes.ameliali.com](https://notes.ameliali.com/).

```bash
npm install
npm run dev      # local dev server
npm run build    # type-check and build into dist/
npm run lint
```

- `src/categories.ts` maps each site category to a top-level vault folder.
- Only notes with an `order:` number in their frontmatter are listed.
- `plugins/` holds the build-time Vite plugins: `noteDates` (when each note was added, from git)
  and `notesGraph` (emits `graph.json` of notes and their wikilinks).
- Pushes to `main` deploy through `.github/workflows/ci.yml`.
