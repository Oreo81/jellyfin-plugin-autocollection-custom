# Auto Collections Custom for Jellyfin

A Jellyfin **10.11** plugin that creates and maintains collections automatically.
It started from [Auto Collections](https://github.com/KeksBombe/jellyfin-plugin-auto-collections)
by KeksBombe (itself based on Smart Collections by Claus Vium) and is now a separate plugin,
with its own id, so it can be installed on its own.

## What it does

- **Simple collections**: pick a criterion (title, genre, studio, actor, director, writer or tag),
  a media type and a search string.
- **Advanced collections**: a boolean expression combining any criteria with `AND`, `OR`, `NOT`
  and brackets, for example `STUDIO "Marvel Studios" OR TAG "mcu"`.
- **Folder collections** (new, optional): pick one of your library folders (folders outside every
  library are refused, since Jellyfin may not be able to read them), the settings page lists its sub-folders,
  and each one you tick becomes a collection holding every movie and series stored in it, at any
  depth. With `F:\4 - UNIVERS ANIME` containing `Evangelion` and `Leijiverse`, ticking both gives
  the collections *Evangelion* and *Leijiverse*. Sub-folders added later appear unticked and are
  left alone until you tick them. Optional text can be put before or after the folder name.
- **Collections tab** (new): a *Collections* tab next to *Home* and *Favorites* on the home page,
  listing every collection. Needs the
  [File Transformation](https://github.com/IAmParadox27/jellyfin-plugin-file-transformation) plugin;
  can be turned off and renamed in the settings.
- **My media**: an option hides Jellyfin's *Collections* library from the *My media* sections of
  the home page (also needs File Transformation).
- A **Preview** button shows what a rule would add and remove before anything is written.

Every rule is re-evaluated on each run (every 24 h by default, or from the settings page).

📖 [Usage guide and full criteria reference](USAGE.md)

## Install

1. Dashboard → **Plugins** → **Repositories** → **+**, and add:

   ```
   https://raw.githubusercontent.com/Oreo81/jellyfin-plugin-autocollection-custom/main/manifest.json
   ```

2. Catalog → **Auto Collections Custom** → Install, then restart Jellyfin.

Do not install it next to the original *Auto Collections*: both answer on the same API routes.

### Moving from Auto Collections

Your rules live in `plugins/configurations/Jellyfin.Plugin.AutoCollections.xml`. Copy that file to
`Jellyfin.Plugin.AutoCollectionsCustom.xml` in the same folder before the first start, then remove
the old plugin. Collections the old plugin made are recognised and kept.

## Build

```
python pack.py <github-owner> <version>
```

builds the release zip in `dist/` and writes its entry in `manifest.json`.

## License

MIT, see [LICENSE](LICENSE).
