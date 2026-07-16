// api/verify-payment.js
// Verifies a Paystack transaction AFTER the popup reports success.
// Never trust the browser's "success" — this is the check that actually
// confirms money landed. Called with the transaction reference.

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
    const { reference } = req.body || {};
    if (!reference) {
      return res
        .status(400)
        .json({ status: false, message: "Missing reference" });
    }

    const verifyRes = await fetch(
      `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${SECRET}`,
          "Content-Type": "application/json",
        },
      }
    );

    const data = await verifyRes.json();

    if (!data.status) {
      return res
        .status(502)
        .json({ status: false, message: data.message || "Verify failed" });
    }

    const tx = data.data;

    // The one field that decides whether to deliver value
    const paid = tx.status === "success";

    return res.status(200).json({
      status: true,
      paid,
      reference: tx.reference,
      amount: tx.amount, // in kobo, as actually paid
      service: tx.metadata?.service ?? null,
      plan: tx.metadata?.plan ?? null,
    });
  } catch (err) {
    return res
      .status(500)
      .json({ status: false, message: "Something went wrong" });
  }
}
