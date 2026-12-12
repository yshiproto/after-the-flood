# Landing the stack

Land bottom-up, one PR at a time, from `/Users/yifanshi/Projects/anth265`. Each PR's base is its parent branch, so after a parent merges, move the next PR's base to `main` before merging it. Read each PR back after merging, because a merge command can report success when a queue only accepted the request.

```bash
gh pr merge 1 --squash --delete-branch
gh pr view 1 --json state,mergedAt -q '[.state,.mergedAt]|join(" ")'

for pr in 2 3 4 5 6 7; do
  gh pr edit $pr --base main
  gh pr merge $pr --squash --delete-branch
  gh pr view $pr --json state,mergedAt,baseRefName
done
```

Order and heads as verified on 2026-12-12:

| PR | Branch | Head | What it adds |
|---|---|---|---|
| 1 | atf-1-game-core | 0e5fb28 | rules, replay CLI, route files |
| 2 | atf-2-map | 25aa926 | isometric map, district selection |
| 3 | atf-3-loop | 2814a6c | HUD, week loop, Results |
| 4 | atf-4-teach | 6de0b66 | title, tutorial, copy, sources |
| 5 | atf-5-save | ce895e9 | save, undo, reset |
| 6 | atf-6-a11y | a4cdc01 | accessibility, layout, art states |
| 7 | atf-7-publish | f80080f | README, CI, Pages workflow, demo recorder |

## Deploy gate

Landing PR 7 runs the workflow's deploy job only if Pages is on. Turning on Pages publishes the game, so it is a separate decision.

```bash
gh api -X POST repos/yshiproto/after-the-flood/pages -f build_type=workflow
gh run list --branch main --limit 3
gh api repos/yshiproto/after-the-flood/pages -q .html_url
```

Then confirm the public URL plays through, from the `main` checkout:

```bash
url=$(gh api repos/yshiproto/after-the-flood/pages -q .html_url)
PLAYWRIGHT_BASE_URL=$url npx playwright test reference-route --project=chromium
```

## Still the operator's own work

- The course abstract of about 500 words.
- The final upload of the gameplay video. `npm run demo` regenerates `media/demo.mp4`.
- One look at the Farmer citation link in a real browser. Automated clients get a Cloudflare challenge from the publisher, so no check here could confirm it.
