# Release Studio publishing upgrade

Prepared for natesavard/natesavard.github.io at 5077667ee6c15626c52576888b724b7d3514b864.
This is an offline build. No media, account passwords or tokens are included.

## Deployment

1. Check out studio-publishing-recovery. Review the diff against the active Cloudflare Worker and routes before replacing anything. Preserve any dashboard-only changes, existing secrets, D1 and R2 bindings and other routes. The Worker must serve natesavard.com/upload and /upload/* including /upload/reel/*.
2. From cloudflare-release-studio run node test.mjs with Node 24. The tests use SQLite and mock services. Check the account and Worker with npx wrangler@4 whoami and npx wrangler@4 deployments list. Back up the deployed Worker and D1 securely outside the site repo. Do not commit backups.
3. Pause the old renderer after active jobs finish. Check queued releases. Old entries have no publishing choices and require manual review. Run npx wrangler@4 d1 execute nate-release-studio --remote --file=publishing.sql to add the post queue. Do not reset the database. Verify existing secrets listed in README.md.
4. Configure Instagram API with Instagram Login for a professional account. Register https://natesavard.com/upload/oauth/instagram/callback exactly. Allow instagram_business_basic and instagram_business_content_publish. Set IG_APP_ID and IG_APP_SECRET as Worker secrets. Keep secrets out of GitHub and chat. A Reel uses the portrait render and can also appear in the feed. The Instagram fetch URL is a private random bearer link valid for up to one hour while processing. Avoid logging these URLs. A long or unsupported video can be rejected by Instagram. This build does not trim tracks.
5. Run npx wrangler@4 deploy --dry-run then npx wrangler@4 deploy only after checking the target. Verify the one-minute cron. It alternates platforms. Merge the matching workflow and resume Actions. Old runners cannot claim new jobs. The workflow only renders. A manual GitHub run claims the oldest queued release, so check the queue before triggering it.
6. Sign into /upload, reconnect YouTube to the correct channel, and connect Instagram. Verify the handle. First test with both boxes off. Only test live publications with permission. Confirm the selected videos, captions and visibility. YouTube defaults to private. Instagram is opt-in and has separate visibility.
7. Check YouTube Studio before each old retry. Look at private and unlisted uploads as well. Old rendered releases can already be published. Retry only missing uploads. Recovery validates the stored landscape MP4 structure and restores references where available. If R2 objects expired, recover from original masters. Review means the remote result is uncertain. Check the platform before any retry. Never replay the whole queue blindly.

## Rollback

Disable the workflow and pause the publishing trigger. Reconcile in-flight remote posts first. Keep the additive table and saved media. Restore the previous Worker and workflow together only after isolating new jobs. The old workflow automatically attempts YouTube for every queued release regardless of selected destinations.
