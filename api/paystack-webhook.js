// api/paystack-webhook.js
// Paystack calls THIS endpoint server-to-server the moment a payment succeeds.
// It doesn't depend on the customer's browser at all — so a booking is never
// lost even if they close the tab. On a verified charge.success it emails you
// the full booking details.
//
// SECURITY: every Paystack webhook is signed. We verify the signature against
// the RAW request body (not a re-parsed version) before trusting anything.

import crypto from "crypto";

// Turn OFF Vercel's automatic body parsing so we can read the raw bytes.
// The signature is computed over the raw payload — re-serialized JSON won't match.
export const config = {
  api: {
    bodyParser: false,
  },
};

// Read the raw request body as a string
async function readRawBody(req) {
  const chunks = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === "string" ? Buffer.from(chunk) : chunk);
  }
  return Buffer.concat(chunks).toString("utf8");
}

function nairaFromKobo(kobo) {
  if (typeof kobo !== "number") return "";
  return "₦" + (kobo / 100).toLocaleString("en-NG");
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ status: false, message: "Method not allowed" });
  }

  const SECRET = process.env.PAYSTACK_SECRET_KEY;
  if (!SECRET) {
    return res.status(500).json({ status: false, message: "Not configured" });
  }

  let raw;
  try {
    raw = await readRawBody(req);
  } catch (err) {
    return res.status(400).json({ status: false, message: "Bad body" });
  }

  // 1) Verify the signature — reject anything that isn't genuinely from Paystack
  const signature = req.headers["x-paystack-signature"];
  const expected = crypto
    .createHmac("sha512", SECRET)
    .update(raw)
    .digest("hex");

  if (!signature || signature !== expected) {
    return res.status(401).json({ status: false, message: "Invalid signature" });
  }

  // 2) Parse now that we trust it
  let event;
  try {
    event = JSON.parse(raw);
  } catch (err) {
    return res.status(400).json({ status: false, message: "Bad JSON" });
  }

  // 3) Acknowledge FAST. Paystack retries if we're slow, which causes duplicate
  //    emails. We respond 200 immediately, then do the email work after.
  res.status(200).json({ received: true });

  // 4) Only act on a successful charge
  if (event.event !== "charge.success") return;

  const data = event.data || {};
  if (data.status !== "success") return;

  const meta = data.metadata || {};
  const NOTIFY_EMAIL = process.env.NOTIFY_EMAIL || "REPLACE_WITH_YOUR_EMAIL@example.com";
  const RESEND_KEY = process.env.RESEND_API_KEY;

  // Build a readable email
  const lines = [
    "New PAID booking — Versatile Maria Services",
    "",
    `Service:  ${meta.serviceLabel || meta.service || "—"}`,
    `Name:     ${meta.fullName || "—"}`,
    `Phone:    ${meta.phone || "—"}`,
    `Email:    ${data.customer?.email || "—"}`,
    `Address:  ${meta.address || "—"}`,
    `Date:     ${meta.pickupDate || "—"}`,
  ];
  if (meta.deliveryDate) lines.push(`Delivery: ${meta.deliveryDate}`);
  if (meta.note) lines.push(`Note:     ${meta.note}`);
  lines.push("");
  lines.push(`Amount:   ${nairaFromKobo(data.amount)}`);
  lines.push(`Ref:      ${data.reference}`);
  const text = lines.join("\n");

  // If email isn't configured yet, at least log it so nothing is silently lost
  if (!RESEND_KEY) {
    console.log("PAID BOOKING (email not configured):\n" + text);
    return;
  }

  // 5) Send the notification email via Resend
  try {
    await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${RESEND_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        // Until you verify your own domain in Resend, use their test sender:
        // 'onboarding@resend.dev'. After verifying, use e.g. bookings@deepsoak.com
        from: process.env.EMAIL_FROM || "onboarding@resend.dev",
        to: NOTIFY_EMAIL,
        subject: `New paid booking — ${meta.serviceLabel || meta.service || "Versatile Maria Services"}`,
        text,
      }),
    });
  } catch (err) {
    // Paystack already got its 200; log so you can follow up if email fails
    console.log("Email send failed for ref " + data.reference + ":", err);
  }
}
