# RushLess feature update

Apply `supabase/migrations/004_features.sql` once in the Supabase SQL Editor after migration 003. The updated app requires this migration. Run it before installing the APK or publishing the website.

The rush meter counts active orders for each pickup slot across both outlets. Ties are shown as less busy. It is a count, not a wait-time prediction.

The counter's average uses timestamps recorded when staff mark paid orders ready. Only today's orders with both timestamps contribute. Data from before this update has no ready timestamp.

A student can record one sold-out request per dish per day. Students can rate each dish on a collected order until 10 PM IST. Counter staff see their outlet's daily totals. The nightly maintenance removes individual requests and ratings at 10 PM IST.

The ready alert appears while the app is open when an existing ticket changes to Ready. It is not a background push notification. Payment buttons record money received outside the app.

To test, log in to a counter account, add stock during the stock window, and place a student order. Record payment, then use a kitchen account for the same outlet to mark it preparing, ready, called, and collected. Check the student alert, food check, and counter report. Mark a dish sold out to test demand. Live Supabase, physical phone vibration and scheduled cleanup require separate verification.
