# Highway Hub Discord Bot

Separate Vercel app; does not change Highway Pursuit. HTTP interactions bot plus private admin dashboard.

## Commands
/ping, /help, /bug, /suggest, /announce, /timeout, /kick, /ban.

## Vercel environment variables
DISCORD_APPLICATION_ID
DISCORD_CLIENT_ID (same application ID)
DISCORD_CLIENT_SECRET
DISCORD_PUBLIC_KEY
DISCORD_BOT_TOKEN (sensitive)
DISCORD_GUILD_ID
DISCORD_REDIRECT_URI (for example https://YOUR-APP.vercel.app/api/auth?action=callback)
ADMIN_USER_ID (your Discord user ID)
SESSION_SECRET (long random value)
BUG_REPORTS_CHANNEL_ID
SUGGESTIONS_CHANNEL_ID
ANNOUNCEMENTS_CHANNEL_ID

In Discord Developer Portal, set Interactions Endpoint URL to https://YOUR-APP.vercel.app/api/interactions and add the exact redirect URL above under OAuth2. Invite the bot with Send Messages, Embed Links, Moderate Members, Kick Members and Ban Members permissions as needed. Give it access to the three configured channels.

After environment variables are added and the project redeployed, sign into the dashboard and click Register commands.

Bug reports and suggestions are stored as Discord channel messages, so no separate database is needed. This serverless version does not maintain a Gateway connection; automatic member-join welcome events are not included.
