# QuantEcon fork of `myst-theme` — maintenance guide

This fork lets QuantEcon fix and extend the MyST themes (`book-theme`, `article-theme`) and the `myst-to-react` / `@myst-theme/*` packages before the changes land in `jupyter-book/myst-theme`, and ships the built themes that QuantEcon's books use.

It follows the rules of the [QuantEcon/mystmd fork](https://github.com/QuantEcon/mystmd/blob/main/quantecon/README.md): features are developed on short-lived branches off this fork's `main`, squash-merged, and the branch is deleted. Upstream PRs are prepared later by **cherry-picking** squash commits from `main` onto a fresh branch off `upstream/main`. Read that guide for the reasoning; this one records the commands for this repo and how the books get their themes.

> **About this folder.** `quantecon/` doubles as a local scratch space. By default everything is gitignored; only the files in [`.gitignore`](.gitignore)'s allow-list are tracked — [`README.md`](README.md), [`VERSION.yml`](VERSION.yml), [`UPSTREAM-PRS.yml`](UPSTREAM-PRS.yml), and [`.gitignore`](.gitignore) itself. To track something new intentionally, add it to the allow-list.

## The two tracker files

| File                                   | Question it answers                                                                                                                                                 |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [`VERSION.yml`](VERSION.yml)           | _What QuantEcon squash commits are in our `main`, and which `qe-vN` theme release carries them?_                                                                    |
| [`UPSTREAM-PRS.yml`](UPSTREAM-PRS.yml) | _How do we plan to ship those squash commits upstream?_ Bundles squashes into upstream PR candidates, records cherry-pick order, tracks upstream PR / merge status. |

Keep them in sync — cross-reference is by squash-commit SHA. They are maintained exactly as in the mystmd fork. `UPSTREAM-PRS.yml` holds **only implemented work**: squash commits on `main` that we plan to upstream. Every feature or bug fix that lands on `main` gets a `merged_features` row in `VERSION.yml` and, unless it is fork-only, a place in some candidate's `commits` in `UPSTREAM-PRS.yml`. Anything not yet implemented, whether a planned feature or a diagnosed defect, is an issue in this fork until its commit lands, labelled `upstream` when it concerns upstream's own code. A fix goes upstream only after it lands on `main` and has an entry in `UPSTREAM-PRS.yml`. Status runs `pending` → `open` → `merged`.

## How the books use the fork

A book points `site.template` at the theme zip on one of this fork's releases:

```yaml
site:
  template: https://github.com/QuantEcon/myst-theme/releases/download/qe-v2/book-theme.zip
```

mystmd downloads and unpacks the zip, as it does for the stock `book-theme`. The zip is pinned: unlike `template: book-theme`, which follows whatever `myst-templates/book-theme` holds on the day of the build, a book only changes theme when its `site.template` line changes.

The zips are built by upstream's own [`theme-assets.yml`](../.github/workflows/theme-assets.yml): **publishing a GitHub release** builds `book-theme.zip` and `article-theme.zip` from the tagged commit and attaches them to the release.

`qe-v1` was built from a build-only `release/v1.4` branch: upstream's `myst-to-react@1.4.1` release commit plus the fork's commits, because themes built from upstream `main` then needed a newer mystmd than the books ran. From `qe-v2` on, releases are cut on `main`. Themes built from `main` were checked on 18 Dec 2026 under QuantEcon/mystmd `qe-v17`, with book-econometric-theory.myst on `main` before #10, and under `qe-v16`, with book-dp1 on `main` plus #10. `release/v1.4` is retired: it stays on origin until no book pins `qe-v1`, then is deleted. The `qe-v1` tag and release stay, so books still pinned to it keep building.

`quantecon-theme.mystmd` does not use this fork; it installs `@myst-theme/*` from npm and carries its own patches.

## Branching model

| Branch             | Purpose                                                                                                                                                                                                                               |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `main`             | `upstream/main` **plus** all squash-merged QuantEcon features. Synced from upstream by merge.                                                                                                                                         |
| `feature/<name>`   | One short-lived branch per logical patch, **branched from `origin/main`**, PR'd against `QuantEcon/myst-theme:main`, squash-merged, deleted.                                                                                          |
| `upstream/<topic>` | Short-lived, **branched from `upstream/main`**, carrying cherry-picked squash commits for a PR against `jupyter-book/myst-theme:main`. Deleted once that PR resolves.                                                                 |

## Workflows

Upstream's `Release` workflow (`release.yml`) is **disabled** in this fork's Actions settings, as it is in QuantEcon/mystmd: on every push to `main` it runs changesets (npm publishing, "Version Packages" PRs) and refreshes a rolling `myst-to-react@main` prerelease. Keep it disabled. `Publish GitHub Release` (`publish-github-release.yml`) runs only when `release.yml` calls it or someone starts it by hand, so it does not run here. `Publish theme assets to GitHub Release` (`theme-assets.yml`) must stay enabled, because it builds the zips. `CI` runs on pull requests to `main` and on pushes to `main` and `ci-*` branches.

`Accessibility Audit` (`a11y.yml`) runs on every push to `main` and takes about 7 minutes. It builds the theme, runs the third-party action `berkeley-cdss/myst-a11y@v1` (a moving tag) on the docs, and has `issues: write` so that its last step can open or update an issue labelled `a11y-audit` with the report. In this fork it produces no report: the action's `npm install` fails on the `workspace:*` dependencies (`EUNSUPPORTEDPROTOCOL`), so the last step finds no report and stops. The fork also has no `a11y-audit` label, which the step would need to open an issue. It is left enabled.

## Regular workflow

### Develop a feature

```bash
git fetch origin
git switch --no-track -c feature/<name> origin/main
bun install --frozen-lockfile
# make your changes; add a changeset with `bunx changeset` (the upstream PR needs one)
bun run build && bun run test
git push origin HEAD:refs/heads/feature/<name>
```

Open a PR with **base `QuantEcon/myst-theme:main`** (pass `--repo QuantEcon/myst-theme` to `gh pr create`; without it, `gh` may target the upstream parent). Squash-merge, delete the branch, then add the squash commit to both tracker files.

To check a change in a book before it is released, build the theme from the branch with `make build-book` and point a book's `site.template` at the local `.deploy/book` folder.

### Sync `main` with upstream

```bash
git fetch upstream
git switch main
git merge upstream/main      # a merge commit, never a fast-forward or squash
git push origin main
```

> **Do not use the GitHub "Sync fork" button.** It offers to discard the commits that diverge from upstream, which deletes our features. If a sync has to go through a PR, merge it with **"Create a merge commit"**, never squash or rebase, so that upstream's commits stay in `main`'s history as they are.

## Cutting a `qe-vN` release

Do the metadata first, so the tagged tree is self-consistent:

1. **Metadata PR on `main`.** In `VERSION.yml`, bump `qe_version` to `qe-v<N+1>`, refresh `upstream_base` / `upstream_commit`, and set `tag: qe-v<N+1>` on each untagged `merged_features` entry it includes. For the upstream fields, after `git fetch upstream --tags`, run `git describe --tags --match 'myst-to-react@*' "$(git merge-base origin/main upstream/main)"`: output like `myst-to-react@2.1.1-18-gee6252a8` means `upstream_base: myst-to-react@2.1.1`, `upstream_commit: ee6252a8`.
2. **Squash-merge it.**
3. **Tag the squash commit from step 2 and publish it as a prerelease.** Publishing runs `theme-assets.yml`, which attaches the zips; a prerelease is not marked latest until the zip is checked:
   ```bash
   git fetch origin
   git tag qe-v<N+1> <squash-sha> -m "qe-v<N+1>: <summary>"
   git show qe-v<N+1>:quantecon/VERSION.yml | grep qe_version   # must say qe-v<N+1>
   git push origin qe-v<N+1>
   gh release create qe-v<N+1> --repo QuantEcon/myst-theme --verify-tag --prerelease --title qe-v<N+1> --notes "<summary>"
   ```
4. **Check the zip, then move the books.** Once the run has attached `book-theme.zip`, build a book with the new URL and compare it with its current build. If it passes, mark the release latest (`gh release edit qe-v<N+1> --repo QuantEcon/myst-theme --prerelease=false --latest`) and open the books' `site.template` PRs. If it fails, delete the release and the tag, fix the problem on `main`, and cut `qe-v<N+1>` again from the new squash commit; no book pins it before this step passes. Check it again in a fresh copy of the book, because mystmd reuses a template it has already downloaded into `_build/templates`.

## Opening an upstream PR

1. Look up the candidate in `UPSTREAM-PRS.yml`; its `commits` are the squash SHAs to cherry-pick, in order.
2. `git fetch upstream && git switch --no-track -c upstream/<topic> upstream/main`
3. `git cherry-pick <sha-1> [<sha-2> …]`
4. `git push origin HEAD:refs/heads/upstream/<topic>`, then open a PR with **base `jupyter-book/myst-theme:main`** and **compare `QuantEcon/myst-theme:upstream/<topic>`**. Set the candidate's `status: open` and fill in `upstream.pr` / `upstream.branch`.

### When upstream merges it

Sync `main` with upstream, set the candidate's `status: merged` with `upstream.pr` and `upstream.merged_sha`, and delete the `upstream/<topic>` branch.
