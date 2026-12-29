# RushLess · VIIT mobile and web design

[Refined student homepage](drafts/01-menu-v2.png) · [Earlier five-screen storyboard](drafts/overview.png) · [Presenter scripts](drafts/scripts.md)

Use the new homepage for visual direction. The storyboard still defines the cart, counter, ticket and kitchen interactions.
The mockup contains AI-generated food photography. It does not document actual VIIT portions.
Use separate photos for all 23 dishes in the build. Never ship a screenshot as an interactive screen.

## Student home

At 08:30 the 08:15 slot has passed. Offer immediate service and the 10:00 short break.
Default to the upcoming break. Make the cutoff visible before students add food.

1. Put the serving-cloche mark and RushLess on the left. Put labelled order history and account controls on the right.
2. Show service name and location. At lunch, group items by Annapurna and Food Bite with independent availability.
3. Use a saffron pickup panel with the selected time, deadline and an editable slot control.
4. After checkout, prioritise active tickets above browsing. Show separate deadlines and totals for each outlet.
5. Use photo rows with item, portion, price and one Add button. Replace Add with a quantity stepper after selection.
6. Show all available portions and exact prices before adding variable-size items. A quantity step changes plates.
7. Pin the cart above the safe area. Hide it when empty. Reserve scroll padding so it never obscures the final item.
8. Show outlet totals before split checkout. Display “Two counters, two payments” for mixed lunch orders.

**Deadline copy** — “Book by 9:55 AM” applies before checkout. “Pay by 10:15 AM” applies after booking.
Never silently move a cart to another slot. Show the available alternatives when a deadline passes.
At 14:00 show separate lunch and evening headings if both sessions accept orders. Keep each cart within one service.
Disable sold-out variants independently. Preserve visible prices and offer another size.
If connectivity drops, retain the cart and show “Reconnect to check availability.” Recheck before ordering.

## Design system

| Element | Specification |
| --- | --- |
| Canvas and cards | Ivory #FAF8F0, white #FFFFFF, thin divider #DFE3D8 |
| Text | Ink #112E26 and secondary #52665D |
| Primary action | White on deep green #005642 |
| Pickup and callouts | Ink on saffron #FFC644 |
| Type | Space Grotesk 700 headings, Lato 400/700 body, system fallback with ₹ support |
| Scale | 32 title, 20 section, 16 body, 14 supporting text. Use tabular figures for prices and tokens. |
| Layout | 20px phone gutters, 8px spacing steps, 16px controls, 24px hero corners, 56px primary action height |
| Photos | 96px square thumbnails, 2× source or better, rounded corners, consistent daylight and natural shadows |
| Motion | 160ms cart changes, 200ms ticket reveal. Animate opacity and translation. Respect reduced motion. |

Use the [menu](MEMORY.md) as the food asset checklist. Start with puri, idli, plain dosa, meals and chicken fried rice.
Use steel plates and natural accompaniments. Show two puris and four idlis for their base portions.
Prefer verified canteen photos when available. Mark generated examples as illustrative. Keep captured prices and labels out of assets.
Use local thumbnails with reserved dimensions. Keep text and ordering usable when an image fails.

## Screen map

| Surface | Primary interaction | Guardrail |
| --- | --- | --- |
| Public web / | “Book your break” opens sign-in. Follow sample token 032 from menu to handoff. | Label sample data. Keep login visible without scrolling. |
| Account | Register, sign in, view profile, sign out | Only staff assignments unlock staff routes. |
| Student / menu | Change slot, inspect dish, choose variant, edit quantity | Require a fresh availability check. |
| Cart | Confirm quantities, outlet totals, payment deadlines | Reconfirm changed prices or stock. |
| Ticket | Show number, QR, outlet and order progress | Show unpaid cancellation separately. Preserve manual number lookup. |
| History | View paid, collected receipts by date | Empty state explains when receipts appear. |
| Counter | Scan or enter a number. Verify order and record Cash or UPI. | Show amount before action. Disable both buttons while saving. |
| Kitchen | Start preparation, mark ready, call token, confirm handoff | Display payment time. Keep controls stable during live updates. |
| Stock | Select service and edit daily units, availability, menu and prices | Show reserved counts. Block reductions below commitments. |
| Reports | Switch day or week. Compare sales, payments, collections and missed pickups. | Distinguish zero sales from load failure. |

## Display checks

Use one shared authenticated experience across phone and web. Use adjacent menu and cart panels on wide screens.
Test 320px, 390px and 1440px widths, large text, keyboard-only operation and screen readers.
Give controls at least 44×44 logical pixels and accessible names. Announce cart and order changes once.
Use text alongside status colours. Keep QR codes stationary. Preserve focus after quantity changes and modal dismissal.
For the landing page, inspect 0%, 25%, 50%, 75% and 100% scroll positions with reduced motion on and off.
