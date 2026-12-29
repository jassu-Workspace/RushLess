# Agentix 2K26 · PS01 goal

Win first prize by demonstrating a working VIIT canteen system under realistic break-time demand.
Show how scheduled pickups, accurate stock and a paid queue affect waiting time and counter workload.

## Competition constraints

The [brief](/home/jas/Downloads/AGENTIX_2K26_Detailed_Problem_Statements.docx) lists 29–30 December 2026 at Sagara Block, VIIT.
Day one runs 08:45–15:15. Day two runs 08:30–13:00 and includes the single competition round.
Teams can have up to four members. Organisers announce submission and presentation times.
A locally runnable prototype qualifies. Label sample data, simulated integrations and measured results clearly. AI remains optional.

Functionality carries 25%. Relevance, innovation, usability, technical implementation and live presentation each carry 15%.

## Acceptance checklist

Checked items refer to [local tests](docs/demo-results.md). QR scanning used a simulated camera.

- [x] Show the campus problem, approach and demo entry point on the landing page.
- [ ] Run all three roles on Expo mobile and the full web app against one Supabase database.
- [x] Check roll year, college code, admission type and department split. Reject unsupported years.
- [x] Split a lunch cart across outlets. Verify distinct consecutive tokens when no other orders intervene.
- [x] Race both outlets for lunch tokens. Verify uniqueness and resets only at session boundaries.
- [x] Test scheduled and immediate hold expiry against simultaneous payment. Restore unpaid quantities once.
- [x] Verify paid orders enter each queue by payment time regardless of booking order.
- [x] Count paid no-shows in revenue and uncollected totals. Exclude them from personal history.
- [ ] Check keyboard navigation, mobile layouts and reduced motion across all roles.
- [x] Register and sign in a student. Reject unauthorised staff access.
- [x] Show all 23 dishes with realistic images, exact portions, prices and outlet availability.
- [x] Let staff manage menus and daily stock independently for both canteens.
- [x] Enforce booking windows and available pickup slots using campus time.
- [x] Support cart edits, price review, confirmation and cancellation without duplicate orders.
- [x] Prove two students cannot buy the last portion simultaneously. Restore eligible cancelled stock exactly once.
- [x] Track Placed, Preparing, Ready and Completed on the student screen.
- [x] Support spoken tokens and QR lookup. Prevent repeated payment or collection.
- [x] Route paid orders to the correct outlet's searchable queue in first-come, first-served order.
- [ ] Verify that only paid, collected purchases survive cleanup in the student's cloud history across devices.
- [x] Verify daily and weekly sales, order counts and demand trends against known sample totals.
- [x] Demonstrate 22:00 cleanup with unpaid, paid but uncollected, and collected orders. Verify a retry preserves totals.
- [x] Protect student and payment information. Keep personal data off the public page.

## Live demo

1. Enter Annapurna stock and run the ₹60 puri example in [MEMORY.md](MEMORY.md).
2. Show the stock change and the same token across student, counter and kitchen screens.
3. Confirm payment once. Show collection and the resulting history entry.
4. Switch to Food Bite and demonstrate outlet isolation.
5. Compare concurrent orders against available stock. Show actual outcomes and sales totals.

If time permits, replay identical simulated demand with and without staggered pickup.
Measure counter waiting time, peak queue length and orders served within the break.
Report the assumptions and observed results. Do not claim campus impact from simulation alone.
