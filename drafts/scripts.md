# RushLess · five mobile demo scripts

These are static mockups. The QR encodes VIIT-DEMO-032. It cannot authorise collection or payment.
Use Space Grotesk for headings and Lato for body copy. The PNGs preserve the typography on other devices.

| Screen | Presenter line | Action and proposed transition |
| --- | --- | --- |
| [1 · Menu](01-menu.png) | “At 8:30, I can reserve breakfast for my 10 o’clock break.” | Select two puri plates. Update the cart total to ₹60 in place. |
| [2 · Cart](02-cart.png) | “Two plates give me four puris. I have until 10:15 to pay.” | Choose the short break and place the order. Reveal the ticket with a short fade. |
| [3 · Ticket](03-ticket.png) | “I can show my QR or just say 32 at Annapurna.” | Point out the payment deadline. Keep the QR and token still. |
| [4 · Counter](04-counter.png) | “The cashier checks the amount and records how I paid.” | Find 032 and confirm cash after receiving ₹60. Disable both actions while saving. |
| [5 · Kitchen](05-kitchen.png) | “Token 32 goes before 29 because I paid first.” | Call 032. Show a separate collection action after calling. Confirm only after handoff. |

## Visual direction

Use ivory #FAF8F0 for quiet surfaces, green #005642 for primary actions and saffron #FFC644 for emphasis.
Use #112E26 text on saffron. Pair each status with a written label.
Keep at least 44 × 44 logical pixels per touch target. Keep queue positions stable while staff interact.
Use 160 ms opacity transitions for state changes. Skip movement with reduced motion enabled.
The menu shows the first three of eight items. The build should use verified food photos when available.
