# Agentix 2K26 · PS01 Smart Canteen

Start here for campus requirements. Read [STATUS.md](STATUS.md) for unresolved decisions and [GOAL.md](GOAL.md) for acceptance criteria.

Jaswanth chose PS01 for VIIT, Duvvada. RushLess remains a working name.
The campus details below come from Jaswanth. The [competition brief](/home/jas/Downloads/AGENTIX_2K26_Detailed_Problem_Statements.docx) defines the judging criteria.

## Product

Use one mobile app, one central cloud database and a public landing page explaining the problem and approach.
Use React Native with Expo for mobile and Supabase PostgreSQL, Auth and Realtime for shared data.
The website includes the complete application alongside the landing page. React is the proposed web stack.
Use the approved green, saffron and ivory palette with realistic food imagery. See [UI plan](UI-PLAN.md).

| Role | What the person does |
| --- | --- |
| Student | Register, sign in, browse menus, edit the cart, book pickup, track orders and view collected orders. |
| Admin at the counter | Enter daily stock, update availability, find orders, inspect items and confirm cash or UPI payment. |
| Inventory and food service | Find paid tokens, serve the queue, call numbers and confirm collection. |

Both canteens use the same staff screens. Restrict staff access to their assigned outlet, including searches and stock changes.
Annapurna Canteen is the main canteen. It serves only tiffins and meals. Food Bite serves everything else.

## Student accounts

Students register before signing in with their roll number and password.
The supplied example is `24L31A1910`. Keep this reference out of public demos.

| Segment | Campus meaning |
| --- | --- |
| 24, 25 or 26 | Admission year. Reject all other prefixes. |
| L3 | Common VIIT code |
| 1 or 5 | 1 means regular entry in semester one. 5 means lateral entry in year two, semester three. |
| A | Autonomous |
| 1910 | Four-character suffix. The example uses department 19 and student number 10. |

Jaswanth identifies 19 as ECE, Electronics and Computer Engineering, across batches.
Require L3, then 1 or 5, then A. Split the four-character suffix into department and student pairs.
Allow four digits or four letters as originally described. Mixed suffixes and college email verification remain unspecified.

## Daily schedule

Use campus local time (IST). The table uses a 24-hour clock.
Booking windows control checkout. Pickup choices identify when students intend to collect food.

| Service | Stock opens | Booking | Service hours | Advance pickup (booking cutoff) |
| --- | --- | --- | --- | --- |
| Tiffins | 06:30 | 07:30–10:40 | 08:00–11:00 | 08:15 (08:10), 10:00 (09:55) |
| Lunch | 10:15 | 11:40–14:00 | 12:15–14:05 | 12:15 (12:10), 13:05 (13:00) |
| Evening snacks | 12:30 | 14:00–17:10 | 14:30–17:30 | Immediate pickup during service |

Classes start at 08:30. Short break runs 10:00–10:30. Lunch batches run 12:15–13:05 and 13:05–14:05.
Apply the five-minute advance cutoff to the revised second lunch start. This makes 13:00 the proposed cutoff.
Offer immediate orders during service until booking closes, subject to kitchen capacity.
For evening preorders from 14:00, propose 14:30 as the earliest pickup.
All admins can manage stock for their assigned outlet from inventory opening through service. Reset daily stock each day.
Proposed units are shared pieces for variable portions and plates for fixed portions. Confirm units with staff.

### Reservations and token numbers

Split a mixed cart into one order per outlet at checkout. Each gets its own total, token, QR and payment.
Reserve stock until 15 minutes after scheduled pickup or 15 minutes after placement for immediate orders.
Release unpaid holds once on expiry. Never release paid orders through the expiry job.
A late lunch order could outlast service. Proposed policy limits holds to closing time and displays the deadline before checkout.

Start at 1 for each campus date and session. Use one atomic sequence shared across both outlets.
Tiffins, lunch and evening snacks each reset independently. Neither pickup batches nor outlet switches reset the sequence.
Keep numbers within 1–999. Proposed overflow policy stops new orders at capacity without reusing numbers.
Scope staff lookup by session, date and assigned outlet. Use internal identifiers to distinguish repeated numbers across sessions.

## Menu and prices

Show relevant food images, prices, portions and current availability. Each price column below represents one selectable portion.
A dash means the outlet does not sell that option.

### Annapurna Canteen · morning

| Item | ₹20 | ₹25 | ₹30 |
| --- | --- | --- | --- |
| Idli | 4 pieces | 5 pieces | 6 pieces |
| Onion bonda | 3 pieces | 4 pieces | 5 pieces |
| Mysore bonda | 3 pieces | 4 pieces | 5 pieces |
| Plain dosa | — | 1 dosa | — |
| Onion dosa | — | — | 1 dosa |
| Masala dosa | — | — | 1 dosa |
| Puri | — | — | 2 pieces |
| Vada | — | 3 pieces | 4 pieces |

### Lunch

| Outlet | Item | Price |
| --- | --- | --- |
| Annapurna Canteen | Meals | ₹70 |
| Food Bite | Fried rice | ₹70 |
| Food Bite | Egg fried rice | ₹80 |
| Food Bite | Chicken fried rice | ₹100 |
| Food Bite | Dum biryani | ₹160 |
| Food Bite | Fry biryani | ₹180 |
| Food Bite | Boneless biryani | ₹220 |

Meals include rice, curry, fry, sambar, curd and a sweet.

### Food Bite · evening

| Item | Price |
| --- | --- |
| Veg Manchuria | ₹60 |
| Chicken Manchuria | ₹120 |
| Chilli chicken | ₹120 |
| Veg noodles | ₹40 |
| Egg noodles | ₹50 |
| Egg roll | ₹50 |
| Chicken roll | ₹60 |
| Chicken noodles | ₹70 |

## Counter and pickup workflow

1. Students select available items across outlets, portions and pickup times.
2. They can edit quantities or remove items before reviewing prices and placing the order.
3. For each order, show a numeric token from 1 to 999 and a QR code. Students may speak the number instead.
4. Counter staff search by number or scan the QR. They check the order, pickup slot and total.
5. Staff confirm receipt using Cash or UPI. This completes payment at the counter.
6. Send paid orders to the inventory screen. Sort by payment confirmation time within each outlet and pickup window. Support token search.
7. Staff prepare the food, call the token when ready and hand it to the student.
8. Staff mark collection complete. Only paid and collected orders qualify for student history.

Track payment separately from fulfilment. The brief expects Placed → Preparing → Ready → Completed.
Cash and UPI buttons record staff confirmation. They do not process or independently verify transfers.

### Reference order

At 08:30 a student books two ₹30 puri plates for 10:00 at Annapurna.
Token 32 represents four puris for ₹60. The cashier searches 32 and confirms payment.
Food staff call 32 and confirm handoff. The student can now see the purchase in history.

## Nightly cleanup at 22:00 IST

Include paid but uncollected orders in revenue and separate uncollected statistics. Count each payment once.
Preserve sales summaries and trends before deleting daily operational records.
Remove order IDs, tokens, QR references, delivery details and unnecessary transaction records.
Delete unpaid orders and paid orders nobody collected. Neither belongs in student history.
Retain lightweight cloud receipts only for paid and collected orders. Students can access their own history across devices.
Store only student ID, canteen name, food items, quantities, total amount, payment method, date and time.
Exclude operational order IDs, tokens and QR codes from receipts.
Keep student accounts and menu configuration outside the daily order cleanup.
