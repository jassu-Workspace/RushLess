# Publish RushLess on Vercel

The repository root contains an Expo and React Native project. Vercel runs `npm run build` and publishes `dist`.

1. Create a GitHub repository and upload the RushLess source.
2. Open Vercel and select **Add New → Project**.
3. Import the RushLess GitHub repository and leave the root directory at the repository root.
4. Add `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` under Environment Variables. Copy the public values from your local `.env`. Do not upload `.env`, the service role key, database password, or Android signing keys.
5. Choose **Deploy**. The included `vercel.json` supplies the build and output settings.
6. Open the deployment URL, create a test student account, and test ordering with counter and kitchen accounts.

Run migrations 001 through 004 in order on a fresh Supabase project. On the existing project, apply only migrations that have not run. Deploy the `rush-register` Edge Function with JWT verification disabled for that function. Read `features-setup.md` for the feature test.

The public environment variables are embedded in the browser bundle. Supabase policies and server-side checks protect data. The student roll number flow does not establish ownership of a roll number. The demo mode requires the local demo server and is not a hosted backend.
