# MonMen Homestay — Booking & Payment Website

A booking website for a homestay chain in Hanoi (3 locations, 10 rooms). Guests pick a room and time, pay by bank-transfer QR, and the booking is confirmed automatically: the payment is verified through a SePay webhook and the stay is written to the room's Google Calendar.

**Live:** [monmenhomestay.netlify.app](https://monmenhomestay.netlify.app)

| Home | Room detail | Booking (mobile) |
| --- | --- | --- |
| ![Home page](docs/screenshots/home.jpg) | ![Room detail with price poster](docs/screenshots/room-detail.jpg) | ![Booking form on mobile](docs/screenshots/booking-mobile.jpg) |

## Features

- **Live availability** read from each room's Google Calendar, with a 30-minute cleaning buffer between stays.
- **Pricing engine** for 2h/4h combos, day combos, overnight stays, 24h stays, weekend rates, extra hours and group surcharges. The same pricing code runs in the browser and on the server, so the price shown is the price charged.
- **Bank-transfer payment by VietQR.** Each order gets its own QR with the exact amount and order code, valid for 15 minutes.
- **Automatic confirmation.** SePay calls a webhook when money arrives; the server checks the signature, bank account, amount and timing, then creates the calendar event with the guest's details.
- **Safe against duplicates and races.** Each bank transaction is recorded once, calendar event IDs are derived from the order ID, and a script lock serialises writes.
- **Room search** across all locations by date, time and number of guests.
- **ID photo upload** for check-in, stored privately and deleted automatically after 24 hours.
- **Rate limiting** per client and per phone number.

## Architecture

```mermaid
flowchart LR
    G[Guest browser<br/>static site] -->|search, create order| F[Netlify Function<br/>monmen.mjs]
    F -->|shared secret| A[Google Apps Script<br/>Web App]
    A --> S[(Google Sheets<br/>Orders, Transactions)]
    A --> C[Google Calendar<br/>one calendar per room]
    B[Bank / SePay] -->|webhook, HMAC-SHA256| W[Netlify Function<br/>sepay-webhook.mjs]
    W -->|verified transaction| A
    G -->|poll order status| F
```

### Payment flow

```mermaid
sequenceDiagram
    participant Guest
    participant Site as Website + Netlify
    participant GAS as Apps Script
    participant SePay
    participant Cal as Google Calendar
    Guest->>Site: choose room, time, guests
    Site->>GAS: create order (price re-checked on server)
    GAS-->>Site: order ID + VietQR
    Guest->>SePay: bank transfer with order code
    SePay->>Site: webhook (signed)
    Site->>GAS: verified transaction
    GAS->>GAS: match account, amount, time window
    GAS->>Cal: create event with guest details
    Site-->>Guest: booking confirmed
```

## Tech stack

| Layer | Technology |
| --- | --- |
| Frontend | HTML, CSS, vanilla JavaScript (no framework) |
| API layer | Netlify Functions (Node.js 22, ES modules) |
| Backend | Google Apps Script Web App |
| Data | Google Sheets (order ledger), Google Drive (temporary uploads) |
| Scheduling | Google Calendar API |
| Payments | VietQR + SePay webhooks with HMAC-SHA256 |
| Tests | Node.js built-in test runner (62 tests) |

## Project structure

```
website/              static site (pages, pricing.js, availability.js, booking flow)
netlify/functions/    monmen.mjs (public API), sepay-webhook.mjs (payment webhook)
server/api.mjs        shared request validation and signature checks
google-apps-script/   MonMenCalendar.gs (orders, payments, calendar)
scripts/              sync-booking-core.mjs copies shared pricing code into Apps Script
tests/                unit and integration tests with an Apps Script test harness
docs/                 setup, operations and test checklists (Vietnamese)
```

## Run the tests

```bash
npm test
```

The tests run the real Apps Script file inside a mocked Google environment (Sheets, Drive, Calendar, UrlFetch), so the full booking and payment flow is covered without touching live services.

## Configuration

Secrets are never committed. Copy `.env.example` to `.env` for local use, and set the same values as environment variables on Netlify:

- `MONMEN_APPS_SCRIPT_URL`: the Apps Script Web App URL
- `MONMEN_BACKEND_SECRET`: shared secret between Netlify and Apps Script
- `SEPAY_WEBHOOK_SECRET`: HMAC key from the SePay webhook settings

Bank account, room calendar IDs and the upload folder are stored in Apps Script **Script Properties**. Full setup steps are in [docs/HUONG_DAN_CAI_DAT.md](docs/HUONG_DAN_CAI_DAT.md).

After changing `website/pricing.js` or `website/availability.js`, run `node scripts/sync-booking-core.mjs` so the Apps Script copy stays identical, then redeploy the Apps Script Web App as a new version.

## Author

Nguyen Duc Hong Lam

nguyendhlam11@gmail.com
