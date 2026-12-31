# ASCII profile card

[![CI](https://github.com/hu553in/ascii-profile-card/actions/workflows/ci.yml/badge.svg)](https://github.com/hu553in/ascii-profile-card/actions/workflows/ci.yml)

GitHub Action that generates Neofetch-style SVG profile cards with daily ASCII art and GitHub stats.
It publishes dark and light variants to a dedicated branch that you can embed in a profile README.

![Example card](https://raw.githubusercontent.com/hu553in/ascii-profile-card/output/dark_mode.svg)

The example is generated from [`example-config.yml`](example-config.yml) by this repository's
[`example.yml`](.github/workflows/example.yml) workflow.

## Quick start

1. Add `.github/workflows/ascii-profile-card.yml` to your profile repository:

   ```yaml
   name: ASCII profile card

   on:
     push:
       branches:
         - main
     schedule:
       - cron: '0 4 * * *'
     workflow_dispatch:

   concurrency:
     group: ${{ github.workflow }}
     cancel-in-progress: false

   jobs:
     card:
       runs-on: ubuntu-latest
       permissions:
         contents: write
       steps:
         - uses: hu553in/ascii-profile-card@v1
           with:
             config: |
               card:
                 lines:
                   - { type: header, text: 'Your Name' }
                   - { type: kv, key: Role, value: 'What you do' }
                   - { type: section, title: 'GitHub stats' }
                   - { type: kv, key: Stars, value: '{stars}' }
   ```

   Each workflow run refreshes the stats; the date-seeded art changes daily. The `v1` tag receives
   backward-compatible updates; use an exact tag such as `v1.1.0` or a commit SHA for an immutable
   pin.

2. Embed the generated files in your profile `README.md`, replacing `YOU` with your GitHub login:

   ```html
   <picture>
     <source
       media="(prefers-color-scheme: dark)"
       srcset="https://raw.githubusercontent.com/YOU/YOU/output/dark_mode.svg"
     />
     <source
       media="(prefers-color-scheme: light)"
       srcset="https://raw.githubusercontent.com/YOU/YOU/output/light_mode.svg"
     />
     <img
       alt="ASCII profile card"
       src="https://raw.githubusercontent.com/YOU/YOU/output/light_mode.svg"
     />
   </picture>
   ```

The first successful run creates the orphan `output` branch. Later runs replace its generated files.
See [my GitHub profile README](https://github.com/hu553in/hu553in/blob/main/README.md) for a
complete live example.

## Inputs

| Input    | Default        | Description                                            |
| -------- | -------------- | ------------------------------------------------------ |
| `config` | Required       | Card configuration as an inline YAML document          |
| `token`  | `github.token` | Token used for GitHub stats and the output branch push |
| `branch` | `output`       | Branch that receives the rendered SVG files            |

The workflow needs `contents: write` so the default token can update the output branch. The default
token reads public profile data. To include private contribution data, pass a token that can read
the relevant repositories and write to the profile repository.

## Configuration

Set `card.lines` and, if you use `{uptime}`, set `uptimeStart` to an ISO date (`YYYY-MM-DD`). See
[`example-config.yml`](example-config.yml) for the full configuration.

### Card lines

| Type      | Fields         | Result                                        |
| --------- | -------------- | --------------------------------------------- |
| `header`  | `text`         | Main heading followed by a horizontal rule    |
| `section` | `title`        | Section heading followed by a horizontal rule |
| `kv`      | `key`, `value` | Key/value row with a dot leader               |
| `blank`   | None           | Empty row                                     |

`card.align` aligns values to a shared column (`left`) or the right edge (`right`). `card.lowercase`
applies lowercase after fetched values are inserted. For left alignment, `layout.valueColumn` is a
minimum: longer keys move the value column for the entire card so all rows stay aligned.

Use a YAML literal block to split a value across rows:

```yaml
- type: kv
  key: Backend
  value: |-
    Go, Java/Kotlin, Spring,
    Node.js, Python/Django, gRPC
```

Continuation rows omit the key and dot leader and follow `card.align`. There is no automatic
wrapping. Trailing line breaks are ignored; internal blank rows are preserved. The SVG and ASCII art
grow to fit all rows. Limits: 48 entries, 256 rows, and 120 characters per value, including line
breaks.

### Live placeholders

| Placeholder          | Value                                                      |
| -------------------- | ---------------------------------------------------------- |
| `{repos}`            | Owned, non-fork repositories                               |
| `{contributedRepos}` | Repositories contributed to                                |
| `{stars}`            | Stars across owned, non-fork repositories                  |
| `{followers}`        | Followers                                                  |
| `{contributions}`    | Contributions since account creation                       |
| `{topLanguages}`     | Top four by size using the ten largest languages per repo  |
| `{loc}`              | Lifetime additions minus deletions                         |
| `{locAdded}`         | Lifetime additions, rendered with the theme's add color    |
| `{locDeleted}`       | Lifetime deletions, rendered with the theme's delete color |
| `{uptime}`           | Years and months since `uptimeStart`, using UTC dates      |

Stats are fetched lazily: unused placeholder groups make no API requests. LOC values use GitHub's
precomputed weekly code-frequency data for owned, non-fork repositories and may omit repositories
for which GitHub does not provide statistics.

### Appearance and output

- `art` controls the seed, `columns` / `rows` (rows is a minimum; the art grows to match a taller
  info column), noise, warp, contour bands, and contrast.
- `ascii.flags` is an array of extra converter arguments. Output must remain plain text at the
  dimensions set by `art.columns` and the rendered row count.
- `layout` controls font, spacing, rule width, value column, padding, and corner radius.
- `themes.dark` and `themes.light` define SVG colors.
- `output.dark` and `output.light` set the generated file names and must differ, ignoring case.
- `login` selects the stats account and defaults to the repository owner.

The generated SVG grows to fit the configured rows and longest line, then scales to the width of the
README column.

Use a monospaced font; match `charWidthPx` and `rowHeightPx` to its character size. Emoji, wide
characters, and some combining sequences may not align. Card text and font names are normalized to
Unicode NFC; characters forbidden by XML 1.0 are rejected.

## How it works

The action renders date-seeded noise to PNG with [Sharp](https://sharp.pixelplumbing.com), converts
it to text with [ascii-image-converter](https://github.com/TheZoraiz/ascii-image-converter), fetches
only the needed GitHub data through [Octokit](https://github.com/octokit/graphql.js), renders two
self-contained SVGs, and publishes them with
[actions-gh-pages](https://github.com/peaceiris/actions-gh-pages).

The action currently supports Linux x64 runners such as `ubuntu-latest`.

## Inspiration

This project was inspired by
[Andrew Grant's ingenious profile repository](https://github.com/Andrew6rant/Andrew6rant), whose
automated GitHub stats and lifetime lines-of-code card sparked the idea for a reusable, configurable
action.

## Development

Requirements:

- Bun at the version declared in [package.json](package.json)
- Node.js in the range declared in [package.json](package.json)
- [ascii-image-converter](https://github.com/TheZoraiz/ascii-image-converter)
- [GitHub CLI](https://cli.github.com)
- `actionlint`, `shellcheck`, and `xmllint` for local checks and `cog` for commit hooks

```bash
brew install TheZoraiz/ascii-image-converter/ascii-image-converter
bun ci
CONFIG="$(cat example-config.yml)" GITHUB_TOKEN="$(gh auth token)" bun generate
bun check:all
```

Run `bun check:fix` to apply supported fixes before the full check. For static checks only, use
`bun check:static` or `bun check:static:fix`.

### Releases

Configure Git to sign commits with a key GitHub recognizes. You need permission to push to `main`
and create `v*` tags.

From a clean `main` checkout tracking `origin/main`, run:

```bash
bun release:patch
```

Use `bun release:minor` or `bun release:major` instead for a larger version change.

Release It! updates `package.json` and creates the release commit after the pre-commit checks pass.
It then creates the annotated `vX.Y.Z` tag and pushes both.

CI creates a draft GitHub release with generated notes. Enable **Publish this Action to the GitHub
Marketplace**, choose the Marketplace categories, and publish the draft. Publishing makes the exact
release immutable and moves its floating major tag, such as `v1`, to the newly published stable
version.

## License

[MIT](LICENSE)
