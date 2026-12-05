# Release Studio cloud restoration

This Worker is the private control plane. It stores only encrypted OAuth refresh
tokens in D1 and source/render media in R2. It never contains browser-visible
credentials. GitHub Actions is the separate, free FFmpeg renderer.

## Required Worker secrets

- `STUDIO_USER`, `STUDIO_PASSWORD`
- `RELEASE_STUDIO_RUNNER_TOKEN` (a long random secret shared only with GitHub Actions)
- `YOUTUBE_CLIENT_ID`, `YOUTUBE_CLIENT_SECRET`
- `OAUTH_ENCRYPTION_KEY` (32 random bytes encoded as base64)

## Required GitHub Actions secrets

- `RELEASE_STUDIO_URL` = `https://natesavard.com`
- `RELEASE_STUDIO_RUNNER_TOKEN` = the same Worker secret

Apply the schema before deploying Worker code. Do not store any of these values
in Git, page JavaScript, workflow files, or GitHub Actions logs.
