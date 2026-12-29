# Supabase accounts and Jarvis setup

The site remains static on GitHub Pages. Supabase handles email/password accounts, and the Jarvis Edge Function calls the AI provider without exposing its secret in browser code.

## 1. Configure Supabase Auth

1. Create a Supabase project and enable email/password sign-in under **Authentication → Providers**.
2. Set the site URL to `https://krishnasharma09008-hub.github.io/nexo-games/` and add it to the allowed redirect URLs.
3. Configure email confirmation to match how you want new accounts verified. If confirmation is enabled, users verify their email and then sign in on the site.
4. In `supabase-config.js`, set `url` to the project URL and `anonKey` to the project's **publishable/anon key**. This key is intended for browser use. Never put a service-role key or AI-provider key in this file.

## 2. Deploy Jarvis

Install the Supabase CLI, authenticate, link this repository to the project, and deploy the function:

```sh
supabase login
supabase link --project-ref YOUR_PROJECT_REF
supabase db push
supabase functions deploy jarvis
```

The migration creates private daily usage tables and an atomic quota function. Each signed-in account can send up to 20 Jarvis requests per UTC day, and the whole site is capped at 100 requests per UTC day. The function fails closed if it cannot check the quota. Supabase's Edge Function runtime must have `SUPABASE_SERVICE_ROLE_KEY` available; keep this privileged key only in Edge Function secrets, never in the browser or repository.

In the Supabase dashboard, add `OPENAI_API_KEY` under **Edge Functions → Secrets**. The project URL and anon key are available to the Edge Function as Supabase runtime variables. Optionally add `OPENAI_MODEL` to select another compatible Chat Completions model; the default is `gpt-4o-mini`. Do not commit provider secrets or put them in GitHub Pages configuration.

## 3. Publish and verify

Commit and push the site files to the GitHub Pages branch. Then test account creation, email confirmation if enabled, sign-in/sign-out, and a Jarvis conversation. Jarvis accepts up to 12 recent messages, limits each message to 1,600 characters, and offers only a confirmation-gated action for the two games in `games.js`.

The frontend intentionally keeps account controls disabled until a Supabase URL and public anon key are configured. Jarvis also remains unavailable until the Edge Function is deployed, the quota migration is applied, and its private AI key is set. The global daily request cap limits normal spend but is not a hard monetary billing ceiling. AI-provider usage may incur charges; configure provider-side usage alerts/limits and monitor usage.
