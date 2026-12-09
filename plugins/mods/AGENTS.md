# Mods tier

Mods require Claude Code v2.1.287 or later. Each session surface has its own UI elements. Build the tree from `$.ui.resolve(e)` and document in the mod's README which parts a surface cannot display.

GitHub marketplace mods count as user-installed. An organization that sets `allowManagedModsOnly` blocks them from loading.

Load the mod in Claude Code before running `tsc -p plugins/mods/<name>` locally. Claude Code writes the types to `.claude-plugin/types/` on load.
