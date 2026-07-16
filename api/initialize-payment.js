// api/initialize-payment.js
// Initializes a Paystack transaction. Runs on Vercel (server-side) so the
// secret key and the real prices never touch the browser.

// ── SERVER-SIDE PRICE TABLE (source of truth) ──
// Amounts are in KOBO (₦100 = 10000). Edit these to match your real prices.
// The browser only tells us WHICH service — never how much. This is what
// stops someone from tampering with the amount in devtools.
const PRICES = {
  // Laundry plans
  "Laundry:Basic": 3000_00,
  "Laundry:Standard": 5000_00,
  "Laundry:Premium": 8000_00,
  // Other services (placeholder amounts — edit to match your pricing)
  Cleaning: 10000_00,
  "Interior Decoration": 15000_00,
  "Moving of Property": 20000_00,
  Lawning: 7000_00,
  Pickup: 2000_00,
};

function resolveAmount(service, plan) {
  if (service === "Laundry" && plan) {
    return PRICES[`Laundry:${plan}`] ?? null;
  }
  return PRICES[service] ?? null;
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ status: false, message: "Method not allowed" });
  }

  const SECRET = process.env.PAYSTACK_SECRET_KEY;
  if (!SECRET) {
    return res
      .status(500)
      .json({ status: false, message: "Server not configured" });
  }

  try {
    const { email, service, plan, booking } = req.body || {};

    if (!email || !service) {
      return res
        .status(400)
        .json({ status: false, message: "Missing email or service" });
    }

    const amount = resolveAmount(service, plan);
    if (amount === null) {
      return res
        .status(400)
        .json({ status: false, message: "Unknown service or plan" });
    }

    // Everything the webhook will need to notify you, stored on the transaction.
    // custom_fields makes the key details visible on the Paystack dashboard too.
    const b = booking || {};
    const metadata = {
      service,
      plan: plan || null,
      serviceLabel: b.serviceLabel || service,
      fullName: b.fullName || "",
      phone: b.phone || "",
      address: b.address || "",
      pickupDate: b.pickupDate || "",
      deliveryDate: b.deliveryDate || "",
      note: b.message || "",
      custom_fields: [
        { display_name: "Name", variable_name: "name", value: b.fullName || "" },
        { display_name: "Phone", variable_name: "phone", value: b.phone || "" },
        {
          display_name: "Service",
          variable_name: "service",
          value: b.serviceLabel || service,
        },
        {
          display_name: "Address",
          variable_name: "address",
          value: b.address || "",
        },
      ],
    };

    // Ask Paystack to initialize the transaction
    const paystackRes = await fetch(
      "https://api.paystack.co/transaction/initialize",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${SECRET}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email,
          amount, // trusted amount from our table, in kobo
          currency: "NGN",
          metadata,
        }),
      }
    );

    const data = await paystackRes.json();

    if (!data.status) {
      return res
        .status(502)
        .json({ status: false, message: data.message || "Init failed" });
    }

    // Send only what the frontend needs: access_code + reference
    return res.status(200).json({
      status: true,
      access_code: data.data.access_code,
      reference: data.data.reference,
      amount, // so the frontend can display it if needed
    });
  } catch (err) {
    return res
      .status(500)
      .json({ status: false, message: "Something went wrong" });
  }
}
