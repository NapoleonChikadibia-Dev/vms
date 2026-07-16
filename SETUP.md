# Deep Soak — Paystack Setup

Payment flow is now: fill form → pay via Paystack popup → payment verified
server-side → WhatsApp booking opens (only after payment confirms).

There are two things ONLY you can do: add your keys, and deploy. Everything
else is already wired.

---

## 1. Get your Paystack keys

Log in to your Paystack dashboard → **Settings → API Keys & Webhooks**.
You'll see two keys:

- **Public key** (`pk_test_...` or `pk_live_...`) — safe in the browser
- **Secret key** (`sk_test_...` or `sk_live_...`) — server only, NEVER in code

Use the **test** keys first. Switch to **live** keys only when you're ready
to take real money.

## 2. Add the public key to the site

Open `script.js`, find this line near the payment section:

```js
const PAYSTACK_PUBLIC_KEY = "pk_test_REPLACE_WITH_YOUR_PUBLIC_KEY";
```

Replace it with your real public key.

> Note: with the secure two-step flow used here, the popup is opened via an
> access code from the server, so the public key is mostly there for clarity
> and any future direct-popup use. The secret key on the server is what
> actually authorizes the charge.

## 3. Add the SECRET key to Vercel (not the code)

In your Vercel project → **Settings → Environment Variables**, add the values
below. Only `PAYSTACK_SECRET_KEY` is required to take payments; the rest turn
on email notifications.

| Name                  | Value                                                     | Needed for                    |
| --------------------- | -------------------------------------------------------- | ----------------------------- |
| `PAYSTACK_SECRET_KEY` | your `sk_test_...`                                        | payments + webhook (required) |
| `NOTIFY_EMAIL`        | the inbox to receive bookings                            | email notifications           |
| `RESEND_API_KEY`      | your `re_...` from resend.com                             | email notifications           |
| `EMAIL_FROM`          | `onboarding@resend.dev` (or your verified domain address)| email sender                  |

Save, then redeploy so the functions pick them up.

Without `RESEND_API_KEY` set, payments still work and the webhook still runs —
it just logs the booking (visible in Vercel → the function's logs) instead of
emailing. Add the key when you're ready for inbox notifications.

## 4. Set your real prices

Open `api/initialize-payment.js`. Edit the `PRICES` table. Amounts are in
**kobo** (₦100 = `10000`). The `_00` is just a readability trick:
`3000_00` = 300000 kobo = ₦3000.

```js
const PRICES = {
  "Laundry:Basic": 3000_00,     // ₦3000
  "Laundry:Standard": 5000_00,  // ₦5000
  "Laundry:Premium": 8000_00,   // ₦8000
  Cleaning: 10000_00,           // placeholder — edit
  "Interior Decoration": 15000_00,
  "Moving of Property": 20000_00,
  Lawning: 7000_00,
  Pickup: 2000_00,
};
```

This table is the ONLY place prices are trusted. The browser never sends an
amount — it only says which service — so no one can tamper with the price in
devtools.

## 5. Deploy

```bash
vercel
```

(or push to the connected Git repo). The `api/` folder becomes your three
endpoints automatically:

- `/api/initialize-payment`
- `/api/verify-payment`
- `/api/paystack-webhook`

## 6. Set up email notifications (Resend)

This is what guarantees you hear about every paid booking, even if the customer
closes their browser before tapping the WhatsApp button.

1. Sign up at **resend.com** (free tier is fine)
2. Create an API key (starts with `re_`)
3. Add it to Vercel as `RESEND_API_KEY` (see the table in step 3)
4. Set `NOTIFY_EMAIL` to the inbox where you want bookings to land
5. Emails send from `onboarding@resend.dev` until you verify your own domain in
   Resend. To send from `bookings@deepsoak.com`, verify the domain in Resend
   (needs DNS access) and set `EMAIL_FROM` to that address.

## 7. Point Paystack at your webhook

1. In your Paystack dashboard → **Settings → API Keys & Webhooks**
2. Set the **Webhook URL** to:
   `https://YOUR-VERCEL-DOMAIN/api/paystack-webhook`
3. Save.

Paystack now calls your server directly on every successful payment. The
webhook verifies the signature, then emails you the full booking. This runs
independently of the customer's browser — nothing gets lost.

## Testing

Use Paystack's test card:

- Card: `4084 0840 8408 4081`
- Expiry: any future date
- CVV: `408`
- PIN: `0000`
- OTP: `123456`

To test the webhook specifically, use the **Send test webhook** button on the
Paystack webhook settings page, or just make a test payment and watch your
inbox / Vercel function logs.

---

## How the flow works now

1. Customer fills the form and submits
2. Your server initializes the payment with the real price + all booking details
3. Paystack popup opens; customer pays
4. Your server verifies the payment
5. **Two things happen in parallel:**
   - The customer sees a "Payment Confirmed" panel with a WhatsApp button. Tapping
     it opens WhatsApp with the booking pre-written for them to send you.
   - Paystack calls your webhook server-to-server; your server emails you the full
     booking. **This happens whether or not the customer taps the button** — so you
     never miss a paid booking.

---

## Files

- `index.html`, `styles.css`, `script.js` — the site (static frontend)
- `api/initialize-payment.js` — starts the transaction, sets price server-side,
  attaches booking details to the transaction metadata
- `api/verify-payment.js` — confirms payment before the success panel shows
- `api/paystack-webhook.js` — Paystack calls this on every payment; verifies the
  signature and emails you the booking (your guaranteed notification)
