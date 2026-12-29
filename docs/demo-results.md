# RushLess verification · 29 December 2026

The local test used Linux, Node 26.15, Chrome and an isolated PostgreSQL cluster.
All food photos illustrate the dishes. The test used synthetic users and recorded sample payments.

| Check | Observed result |
| --- | --- |
| TypeScript and ESLint | Both exited with no diagnostics. |
| Admission codes and split arithmetic | Two tests passed. |
| Access and menu | Invalid enrolments, cross-outlet edits and stale revisions failed. All 23 price lists matched. |
| Scheduling | Checked all eight immediate and scheduled options at 18 boundary times. |
| Last plate | Two students raced for one remaining plate. One reservation succeeded. |
| Retries and expiry | Duplicate requests consumed one portion. An expired hold rejected simultaneous payment and restored stock. |
| Lunch tokens | Mixed checkout returned 001 and 002. Concurrent orders kept unique numbers. Allocation stopped at 999. |
| Queue | The earlier payment took priority. Duplicate actions failed. A called no-show allowed the next handoff. |
| Nightly close | Two ₹70 payments yielded ₹140 revenue, one missed pickup and one Annapurna receipt. A second cleanup preserved totals. |
| Browser flow | Five browser contexts covered profile, registration, login, breakfast, split lunch, cancellation, stock and reports. |
| Camera | Chrome decoded the student QR from a simulated camera with external requests blocked. |
| Layout | Reviewed phone and desktop landing screenshots at five scroll positions. Checked keyboard focus and reduced-motion browser sessions. |
| Local server | Home returned 200. An anonymous API request returned 401. An unknown origin returned 403. |
| Dependency audit | npm reported zero known vulnerabilities after scoped updates to css-select and minimatch. |
| Expo | Web, Android and iOS exports succeeded. |

## Native Android release

Gradle assembled version 1.0.0 for ARM64. Android verified the APK signatures with v2 and v3.
The Android 16 emulator installed the first build but could not load libreactnative.so.
The replacement passes alignment checks and extracts native libraries during installation.
The signed replacement installed and cold-started on Android 16 with ARM64 translation.
The [home screen](android-launch.png) rendered with Sign in and Book your break. The activity retained focus.
The original Hermes bundle included the configured Supabase endpoint, public key and campus-domain lookup.
The source archive excludes private signing files and local configuration.

## Review findings

- Payment timestamps can tie. A database sequence now breaks ties.
- A paid no-show previously blocked later collections. The queue now enforces priority through the call stage.
- The browser lacked a favicon. The web export now includes the cloche icon.
- The browser decoder now uses a local WebAssembly file. The test blocks external requests.
- Private tables stay outside the exposed schema. The authenticated RPC checks the user, role, outlet and action.
- The Realtime table contains only a revision counter. The client cannot edit it directly.

## Still unverified

Supabase accepted the configured public key. The RushLess table and campus domain lookup both returned 404.
See README for the current self-registration migration and Edge Function.
No live sign-in, Realtime, scheduled job or backup retention test ran.
No physical camera test, screen-reader audit or full campus load test ran.
The prototype does not process payments. These checks establish no measured improvement in queue times.
