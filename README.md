# RushLess for VIIT

Students reserve food at Annapurna and Food Bite. Each outlet receives a separate ticket and records payment at its counter.
Kitchen staff call paid tickets in order. A student receives a receipt after collection.

## Rehearse locally

The demo runs on this computer. Use a regular Linux account with Node 26 and npm.
The current workspace already has the dependencies and web export. Start it with `npm run demo` after a restart.

For a fresh source checkout, run the following commands.

```sh
npm ci
npm run demo:build
npm run demo
```

Open [RushLess](http://127.0.0.1:4180) in three separate tabs. Choose **Try the demo** in each.

1. Choose **Student**. Add two puri plates, check the ₹60 total and book the 10 AM pickup.
2. Choose **Annapurna · Counter**. Enter the token number or scan its QR. Confirm cash after receiving payment.
3. Choose **Annapurna · Kitchen**. Start preparation, mark ready, call the token and confirm collection.
4. Open **History** on the student tab. Open **Reports** on the counter tab.
5. Tap the clock and choose **12:05 PM**. Open **Lunch** and add meals and chicken fried rice.
6. Check the ₹70 and ₹100 tickets. Switch to Food Bite through **Account → Sign out** in the counter tab.

The sample PostgreSQL database starts at 08:30 IST with 80 stock units per dish.
All tabs share time. Clock changes can expire unpaid orders. Closing the demo day clears tickets and daily stock.
Restart the demo server for fresh data. Use test passwords only. Never expose the local server publicly.

## Install the Android package

Use the signed **RushLess.apk** from the project folder on an ARM64 Android device.
The release embeds the Expo bundle. You do not need Metro or Expo Go.
Keep the private signing files under `.local/signing` safe for future updates.
The source archive excludes those files and the local environment.

## Connect an existing Supabase project

The local `.env` holds the chosen project URL. The source archive includes only `.env.example`.
The app reads `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
A blank publishable key selects rehearsal mode. Never put a service key or database password in an Expo variable.

For a fresh setup, [RushLess-setup.sql](RushLess-setup.sql) combines migrations 001 and 002 in one transaction.
Run it once in the Supabase SQL Editor instead of steps 2 and 3 below.
Check for 23 dishes and three services in its result. Then configure staff and student registration.


1. Check that the project has no existing `rush` schema, `public.rush` function or `public.rush_updates` table.
2. Apply [001_core.sql](supabase/migrations/001_core.sql) once through the authorised SQL editor.
3. Apply [002_jobs.sql](supabase/migrations/002_jobs.sql) once. This schedules expiry and nightly cleanup and publishes a revision counter.
4. Provision separate staff accounts in Supabase Auth. Assign each verified UUID through the SQL editor.
5. Configure student identity as described below. Enter the public `sb_publishable_` key in `.env`.
6. Restart Expo with `npm start -- --clear`. Use the web shortcut or a compatible Expo client.
7. Enter the daily stock through **Counter → Stock** during the stock window. Cloud stock starts at zero.
8. Run `npm run build` to produce the configured website. Rebuild after changing public variables.

Assign only trusted staff accounts. Replace the UUID before running this example.
Use roles `counter` or `kitchen`. Use outlets `Annapurna` or `Food Bite`.

```sql
insert into rush.staff(uid, role, outlet)
values ('REPLACE_WITH_AUTH_USER_UUID'::uuid, 'counter', 'Annapurna');
```

### Student identity

Apply [003_registration.sql](supabase/migrations/003_registration.sql) once after migrations 001 and 002.
Deploy [rush-register](supabase/functions/rush-register/index.ts) as a public Supabase Edge Function.
Disable JWT verification only for this function. Keep project email confirmation enabled.
Never put the service role key in Expo. The function uses Supabase's built-in secrets.

Students enter a roll and password (8 characters minimum, 72 UTF-8 bytes maximum).
Supabase Auth stores credentials under an internal alias. A trigger creates the student profile.
Check registration in the SQL editor with `select roll, registered_at from rush.students order by registered_at desc limit 5;`

Anyone can claim an unused roll. This pilot provides no proof of identity or email password recovery.
Staff must verify identity before assisting with account recovery.

## Operating rules

- The server uses IST. Breakfast booking runs 07:30–10:40, lunch 11:40–14:00 and snacks 14:00–17:10.
- Advance pickups start at 08:15, 10:00, 12:15, 13:05 and 14:30. Immediate orders require an open service.
- A hold ends 15 minutes after the pickup or immediate order minute. Service closing time takes precedence.
- Each session shares tokens 1–999 across outlets. Each outlet and slot defaults to 100 open tickets.
- Idli, both bondas and vada use pieces. Other dishes use plates. Prices use integer paise.
- Cash and UPI buttons record money received outside RushLess. Staff must verify funds before confirming.
- The kitchen calls by payment order within the outlet and slot. A missed call cannot block another handoff.
- At 22:00 IST, maintenance retains outlet totals and collected receipts. It removes operational orders, reservations and inventory.
- The app shows the latest 100 receipts. Database backups follow the project's retention settings.
- The local demo uses the same core SQL with simulated Auth, controlled time and polling.
- Cloud clients subscribe to a revision number. They also refresh periodically. Staff access depends on server-side assignments.

## Verification

```sh
npm run typecheck
npm run lint
npm test
npm run demo:build
CHROME_PATH=/usr/bin/google-chrome npm run test:browser
npm run android:export
npm run ios:export
npm run build
npm audit
```

The browser test starts an isolated instance on 4181. Set CHROME_PATH to your installed Chrome binary.
The test feeds an actual rendered ticket into a simulated camera. Screenshots go to `.local/screens`.
The web decoder uses the bundled ZXing reader. Refresh that file and its licence together when updating the decoder.

Expo exports JavaScript and assets. To reproduce a native Android build, use JDK 21 and the Android SDK.
Run `npx expo prebuild --platform android --no-install` with the public variables configured.
Run `cd android` and then `NODE_ENV=production ./gradlew :app:assembleRelease -PreactNativeArchitectures=arm64-v8a -Pexpo.useLegacyPackaging=true`.
Sign the APK with a private Android signing key before distributing it. The template uses a shared debug key.
For a USB-connected Android development client, use `adb reverse tcp:4180 tcp:4180` to reach the local API.
Use Supabase for separate devices. Test physical cameras and sign-in before using RushLess with students.

See [verification notes](docs/demo-results.md) for the tested scope.
