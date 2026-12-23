# Recipe PR

For `INCONCLUSIVE` because an existing guide lacks coverage, open a separate PR for human review. Never push recipes to the PR being verified.

1. In a new worktree, branch `verify/<pr>-recipes` from `origin/<base>`. Add each missing `features/` recipe, index entry and any driver in the guide's format. Leave existing recipes, criteria, launch and doctor unchanged. Check with [verification-skill maintain](../../verification-skill/references/maintain.md) and commit locally.
2. In a disposable worktree at `<sha>`, merge the recipe branch locally without pushing. Require every new recipe to demonstrate the behavior there and its absence or failure on the base. If any cannot, report the blocker with the verifier's reason.
3. Push only the recipe branch. Run `gh pr create` against the base with title `test: add <skill> recipes for <behavior>` or the repo convention. Include the PR it unblocks and each head and base result. Never approve, enqueue or merge it.
4. Report the recipe PR as the blocker per Step 10 and stop. After a human merges it, the next merge request needs a fresh verdict using the new recipes.
