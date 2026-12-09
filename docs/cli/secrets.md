# Manage secrets

Some services need secrets, such as API keys. The CLI stores them encrypted and passes them only to the programs that need them, through their environment. No `a-novel` command prints a value.

## Store a secret

Store each secret under an ID, typing the value yourself:

```bash
SECRET_ID=openai-key
a-novel secrets set "$SECRET_ID"
```

```bash
a-novel secrets ls                 # the IDs, never the values
a-novel secrets rm "$SECRET_ID"    # delete one
```

## What a repository needs

A repository declares its secrets in `.a-novel/secrets.yaml`, by ID and without values:

```yaml
secrets:
  - env: OPENAI_API_KEY
    id: openai-key
    description: OpenAI API key used by narrative generation.
```

`test`, `build`, `run` and the UI pass them along. A missing secret prints a warning that names it. The platforms declare a single secret: your own [GitHub Packages token](#the-github-packages-token). Core hands out the few values you cannot create yourself, as [Roles and access](/process/roles#access-granted-one-by-one) lists.

## Secrets in an image build

A Dockerfile step that needs a secret mounts it as required:

```dockerfile
RUN --mount=type=secret,id=npm_token,required=true \
    pnpm config set --global "//npm.pkg.github.com/:_authToken" \
      "$(cat /run/secrets/npm_token)"
```

`a-novel build` fills each required secret mount from the environment variable named after its ID, upper-cased, with dashes and dots turned to underscores: `npm_token` reads `NPM_TOKEN`. Declare that variable in the repository's `.a-novel/secrets.yaml`. The stored value then reaches Podman without entering the image or the build output.

## The GitHub Packages token

Platform image builds need your [GitHub Packages token](/dependencies/node#configure):

```bash
a-novel secrets set github-packages-token
```

## Any other command

```bash
a-novel secrets exec --env OPENAI_API_KEY=openai-key -- go run ./cmd/rest
```
