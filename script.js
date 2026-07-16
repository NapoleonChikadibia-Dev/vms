// ── HAMBURGER ──
const hamburger = document.getElementById("hamburger");
const menu = document.getElementById("menu");
hamburger.addEventListener("click", () => menu.classList.toggle("open"));

// ── BUBBLE CURSOR EFFECT ──
const canvas = document.getElementById("bubble-canvas");
const ctx = canvas.getContext("2d");
let W, H;

function resize() {
  W = canvas.width = window.innerWidth;
  H = canvas.height = window.innerHeight;
}
resize();
window.addEventListener("resize", resize);

let mouse = { x: W / 2, y: H / 2 };
const bubbles = [];
let lastSpawn = 0;
let spawnCount = 0;

window.addEventListener("mousemove", (e) => {
  mouse.x = e.clientX;
  mouse.y = e.clientY;

  const now = Date.now();
  if (now - lastSpawn > 180 && spawnCount < 6) {
    spawnBubble(
      mouse.x + (Math.random() - 0.5) * 40,
      mouse.y + (Math.random() - 0.5) * 30,
      true,
    );
    lastSpawn = now;
    spawnCount++;
    setTimeout(() => (spawnCount = Math.max(0, spawnCount - 1)), 1800);
  }
});

window.addEventListener("click", (e) => {
  for (let i = 0; i < 8; i++) {
    spawnBubble(
      e.clientX + (Math.random() - 0.5) * 60,
      e.clientY + (Math.random() - 0.5) * 60,
      false,
    );
  }
});

function spawnBubble(x, y, fromCursor) {
  const size = fromCursor ? 5 + Math.random() * 10 : 8 + Math.random() * 22;
  bubbles.push({
    x,
    y,
    r: size,
    vx: (Math.random() - 0.5) * 0.8,
    vy: -(0.5 + Math.random() * 1.1),
    alpha: 0.5 + Math.random() * 0.3,
    wobble: Math.random() * Math.PI * 2,
    wobbleSpeed: 0.025 + Math.random() * 0.025,
    hue: 180 + Math.floor(Math.random() * 60),
    pop: false,
    popFrame: 0,
  });
}

function drawBubble(b) {
  ctx.save();
  ctx.globalAlpha = b.alpha;
  ctx.translate(b.x, b.y);

  const grad = ctx.createRadialGradient(
    -b.r * 0.3,
    -b.r * 0.35,
    b.r * 0.05,
    0,
    0,
    b.r,
  );
  grad.addColorStop(0, `hsla(${b.hue}, 80%, 98%, 0.9)`);
  grad.addColorStop(0.2, `hsla(${b.hue}, 70%, 90%, 0.4)`);
  grad.addColorStop(0.7, `hsla(${b.hue + 20}, 75%, 75%, 0.25)`);
  grad.addColorStop(1, `hsla(${b.hue + 40}, 80%, 65%, 0.5)`);

  ctx.beginPath();
  ctx.arc(0, 0, b.r, 0, Math.PI * 2);
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.beginPath();
  ctx.arc(0, 0, b.r, 0, Math.PI * 2);
  ctx.strokeStyle = `hsla(${b.hue}, 70%, 88%, ${b.alpha * 0.7})`;
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.beginPath();
  ctx.ellipse(
    -b.r * 0.28,
    -b.r * 0.32,
    b.r * 0.18,
    b.r * 0.09,
    -0.6,
    0,
    Math.PI * 2,
  );
  ctx.fillStyle = `rgba(255,255,255,0.75)`;
  ctx.fill();

  ctx.restore();
}

function drawPop(b) {
  ctx.save();
  ctx.globalAlpha = 1 - b.popFrame / 8;
  const count = 6;
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2;
    const dist = b.r * 0.6 + b.popFrame * 2.5;
    const px = b.x + Math.cos(angle) * dist;
    const py = b.y + Math.sin(angle) * dist;
    ctx.beginPath();
    ctx.arc(px, py, 2 - b.popFrame * 0.2, 0, Math.PI * 2);
    ctx.fillStyle = `hsla(${b.hue}, 80%, 80%, 0.8)`;
    ctx.fill();
  }
  ctx.restore();
}

function drawCursor() {
  const r = 18;
  ctx.save();
  ctx.translate(mouse.x, mouse.y);

  // translucent bubble body
  const body = ctx.createRadialGradient(
    -r * 0.25,
    -r * 0.25,
    r * 0.05,
    0,
    0,
    r,
  );
  body.addColorStop(0, "hsla(200, 90%, 98%, 0.18)");
  body.addColorStop(0.4, "hsla(210, 80%, 85%, 0.12)");
  body.addColorStop(0.8, "hsla(220, 75%, 70%, 0.20)");
  body.addColorStop(1, "hsla(200, 80%, 60%, 0.35)");
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fillStyle = body;
  ctx.fill();

  // iridescent rim
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.strokeStyle = "hsla(200, 85%, 80%, 0.55)";
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // main shine — large soft highlight top-left
  const shine1 = ctx.createRadialGradient(
    -r * 0.3,
    -r * 0.38,
    0,
    -r * 0.3,
    -r * 0.38,
    r * 0.45,
  );
  shine1.addColorStop(0, "rgba(255,255,255,0.75)");
  shine1.addColorStop(0.5, "rgba(255,255,255,0.20)");
  shine1.addColorStop(1, "rgba(255,255,255,0)");
  ctx.beginPath();
  ctx.ellipse(-r * 0.28, -r * 0.34, r * 0.32, r * 0.18, -0.6, 0, Math.PI * 2);
  ctx.fillStyle = shine1;
  ctx.fill();

  // small secondary sparkle
  ctx.beginPath();
  ctx.ellipse(-r * 0.42, -r * 0.5, r * 0.09, r * 0.05, -0.5, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(255,255,255,0.60)";
  ctx.fill();

  // tiny bottom-right reflection for depth
  ctx.beginPath();
  ctx.ellipse(r * 0.38, r * 0.42, r * 0.07, r * 0.04, 0.8, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(255,255,255,0.25)";
  ctx.fill();

  ctx.restore();
}

function loop() {
  ctx.clearRect(0, 0, W, H);

  for (let i = bubbles.length - 1; i >= 0; i--) {
    const b = bubbles[i];

    if (b.pop) {
      drawPop(b);
      b.popFrame++;
      if (b.popFrame > 8) bubbles.splice(i, 1);
      continue;
    }

    b.wobble += b.wobbleSpeed;
    b.x += b.vx + Math.sin(b.wobble) * 0.45;
    b.y += b.vy;
    b.alpha -= 0.003;

    if (b.y + b.r < 0 || b.alpha <= 0) {
      bubbles.splice(i, 1);
      continue;
    }

    if (b.y - b.r < 0 && !b.pop) {
      b.pop = true;
      b.popFrame = 0;
      continue;
    }

    drawBubble(b);
  }

  drawCursor();
  requestAnimationFrame(loop);
}

loop();

// ambient background bubbles
setInterval(() => {
  if (bubbles.length < 40) {
    spawnBubble(Math.random() * W, H + 10, false);
  }
}, 600);

// Map pricing-card plan names to the laundry-plan dropdown values
const LAUNDRY_PLAN_VALUES = {
  Basic: "Basic (Wash & Fold) - ₦3000",
  Standard: "Standard (Wash & Iron) - ₦5000",
  Premium: "Premium (Dry Cleaning) - ₦8000",
};

// Scroll to form AND auto-select service (+ laundry plan if given)
function scrollToForm(plan = null) {
  const bookingSection = document.getElementById("booking");
  if (!bookingSection) return;

  bookingSection.scrollIntoView({ behavior: "smooth", block: "start" });

  const serviceSelect = document.getElementById("service");
  if (!serviceSelect) return;

  // A pricing-card click means the user wants Laundry
  if (plan) {
    serviceSelect.value = "Laundry";
    updateConditionalFields(); // reveal the laundry plan field

    const laundryPlan = document.getElementById("laundryPlan");
    if (laundryPlan && LAUNDRY_PLAN_VALUES[plan]) {
      laundryPlan.value = LAUNDRY_PLAN_VALUES[plan];
    }

    // brief highlight for feedback
    serviceSelect.style.borderColor = "#1D6EC7";
    serviceSelect.style.backgroundColor = "#f0f8ff";
    setTimeout(() => {
      serviceSelect.style.borderColor = "#e0e0e0";
      serviceSelect.style.backgroundColor = "";
    }, 2000);
  }
}

// Show/hide the conditional fields depending on chosen service
function updateConditionalFields() {
  const service = document.getElementById("service").value;

  const cleaningType = document.getElementById("cleaningTypeGroup");
  const frequency = document.getElementById("frequencyGroup");
  const laundryPlan = document.getElementById("laundryPlanGroup");
  const deliveryGroup = document.getElementById("deliveryDateGroup");

  // hide all conditionals first
  [cleaningType, frequency, laundryPlan].forEach((el) => {
    if (el) el.hidden = true;
  });

  if (service === "Cleaning") {
    if (cleaningType) cleaningType.hidden = false;
    if (frequency) frequency.hidden = false;
  } else if (service === "Laundry") {
    if (laundryPlan) laundryPlan.hidden = false;
  }

  // Delivery date only makes sense for Laundry / Pickup
  const needsDelivery = service === "Laundry" || service === "Pickup";
  if (deliveryGroup) deliveryGroup.hidden = !needsDelivery;
}

// Handle all "Book Now" buttons from pricing cards
document.addEventListener("DOMContentLoaded", function () {
  // Laundry pricing cards (Basic/Standard/Premium) -> select Laundry + plan
  const bookNowBtns = document.querySelectorAll(".book-now-btn[data-plan]");
  bookNowBtns.forEach((button) => {
    button.addEventListener("click", function () {
      const plan = this.getAttribute("data-plan");
      scrollToForm(plan);
    });
  });

  // Other service pricing cards -> select that service directly
  const serviceBtns = document.querySelectorAll(".book-now-btn[data-service]");
  serviceBtns.forEach((button) => {
    button.addEventListener("click", function () {
      const svc = this.getAttribute("data-service");
      scrollToServiceForm(svc);
    });
  });

  // Book Pickup buttons from header and hero
  const bookPickupBtns = document.querySelectorAll(".book-pickup");
  bookPickupBtns.forEach((button) => {
    button.addEventListener("click", function () {
      scrollToForm(); // No auto-select, just scroll
    });
  });
});

// Scroll to form and pre-select a non-laundry service
function scrollToServiceForm(serviceName) {
  const bookingSection = document.getElementById("booking");
  const serviceSelect = document.getElementById("service");
  if (!bookingSection || !serviceSelect) return;

  bookingSection.scrollIntoView({ behavior: "smooth", block: "start" });
  serviceSelect.value = serviceName;
  updateConditionalFields();

  serviceSelect.style.borderColor = "#1D6EC7";
  serviceSelect.style.backgroundColor = "#f0f8ff";
  setTimeout(() => {
    serviceSelect.style.borderColor = "#e0e0e0";
    serviceSelect.style.backgroundColor = "";
  }, 2000);
}

// Reveal the right conditional fields whenever the service changes
const serviceSelectEl = document.getElementById("service");
if (serviceSelectEl) {
  serviceSelectEl.addEventListener("change", updateConditionalFields);
}

// ── PAYSTACK CONFIG ──
// Public key is safe in the browser. Replace with your real public key.
// (Secret key lives ONLY in Vercel env vars — never here.)
const PAYSTACK_PUBLIC_KEY = "pk_test_REPLACE_WITH_YOUR_PUBLIC_KEY";
const WHATSAPP_NUMBER = "2348130828193";

// Build the WhatsApp URL for a confirmed booking (used by the success button)
function buildWhatsAppUrl(details) {
  const {
    fullName,
    phone,
    address,
    serviceLabel,
    pickupDate,
    deliveryDate,
    message,
    reference,
    needsDelivery,
  } = details;

  let lines = [
    "*New Booking - Versatile Maria Services*",
    "",
    `*Name:* ${fullName}`,
    `*Phone:* ${phone}`,
    `*Address:* ${address}`,
    `*Service:* ${serviceLabel}`,
    `*Date:* ${pickupDate}`,
  ];
  if (needsDelivery && deliveryDate) lines.push(`*Delivery:* ${deliveryDate}`);
  if (message) lines.push(`*Note:* ${message}`);
  lines.push(`*Payment Ref:* ${reference}`);
  lines.push("_Payment confirmed via Paystack_");

  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(lines.join("\n"))}`;
}

// Reveal the success panel with a WhatsApp button wired to this booking
function showPaymentSuccess(details) {
  const panel = document.getElementById("paymentSuccess");
  const btn = document.getElementById("whatsappNotifyBtn");
  const refEl = document.getElementById("successRef");
  if (!panel || !btn) return;

  const waUrl = buildWhatsAppUrl(details);

  // Fresh handler each time (clone to drop any old listener)
  const freshBtn = btn.cloneNode(true);
  btn.parentNode.replaceChild(freshBtn, btn);
  freshBtn.addEventListener("click", () => {
    window.open(waUrl, "_blank");
  });

  if (refEl) refEl.textContent = "Reference: " + details.reference;
  panel.hidden = false;
  panel.scrollIntoView({ behavior: "smooth", block: "center" });
}

// Handle form submission
const pickupForm = document.getElementById("pickupForm");
const submitBtn = pickupForm ? pickupForm.querySelector(".submit-btn") : null;

if (pickupForm) {
  pickupForm.addEventListener("submit", async function (e) {
    e.preventDefault();

    const fullName = document.getElementById("fullName").value.trim();
    const phone = document.getElementById("phone").value.trim();
    const email = document.getElementById("email").value.trim();
    const address = document.getElementById("address").value.trim();
    const service = document.getElementById("service").value;
    const pickupDate = document.getElementById("pickupDate").value;
    const deliveryDate = document.getElementById("deliveryDate").value;
    const message = document.getElementById("message").value.trim();

    // Conditional fields
    const cleaningType = document.getElementById("cleaningType").value;
    const frequency = document.getElementById("frequency").value;
    const laundryPlan = document.getElementById("laundryPlan").value;

    // Base validation
    if (!fullName || !phone || !email || !address || !service || !pickupDate) {
      alert("Please fill in all required fields.");
      return;
    }

    // Service-specific validation
    if (service === "Cleaning" && !cleaningType) {
      alert("Please select the type of cleaning you need.");
      return;
    }
    if (service === "Laundry" && !laundryPlan) {
      alert("Please select a laundry plan.");
      return;
    }
    const needsDelivery = service === "Laundry" || service === "Pickup";
    if (needsDelivery && !deliveryDate) {
      alert("Please choose a delivery date.");
      return;
    }

    // Readable label + the plan value the backend expects
    let serviceLabel = service;
    let planForBackend = null;
    if (service === "Cleaning") {
      serviceLabel = `${cleaningType} (${frequency})`;
    } else if (service === "Laundry") {
      serviceLabel = laundryPlan;
      // backend price table keys on Basic/Standard/Premium
      if (laundryPlan.startsWith("Basic")) planForBackend = "Basic";
      else if (laundryPlan.startsWith("Standard")) planForBackend = "Standard";
      else if (laundryPlan.startsWith("Premium")) planForBackend = "Premium";
    }

    const bookingDetails = {
      fullName,
      phone,
      address,
      service,
      serviceLabel,
      pickupDate,
      deliveryDate,
      message,
      needsDelivery,
    };

    // Lock the button while we talk to the server / Paystack
    const setBusy = (busy, text) => {
      if (!submitBtn) return;
      submitBtn.disabled = busy;
      submitBtn.textContent = text;
    };

    try {
      setBusy(true, "Starting payment…");

      // 1) Ask our server to initialize the transaction (price is set server-side)
      const initRes = await fetch("/api/initialize-payment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          service,
          plan: planForBackend,
          booking: bookingDetails, // carried into Paystack metadata for the webhook
        }),
      });
      const initData = await initRes.json();

      if (!initData.status) {
        alert(initData.message || "Could not start payment. Please try again.");
        setBusy(false, "Submit Booking");
        return;
      }

      // 2) Open the Paystack popup using the access code from our server
      const popup = new PaystackPop();
      popup.resumeTransaction(initData.access_code, {
        onSuccess: async (transaction) => {
          setBusy(true, "Confirming payment…");

          // 3) Verify server-side before treating it as paid
          try {
            const verifyRes = await fetch("/api/verify-payment", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ reference: transaction.reference }),
            });
            const verifyData = await verifyRes.json();

            if (verifyData.status && verifyData.paid) {
              // 4) Payment real & confirmed → show the WhatsApp notify button
              showPaymentSuccess({
                ...bookingDetails,
                reference: verifyData.reference,
              });
              pickupForm.reset();
              updateConditionalFields();
            } else {
              alert(
                "We couldn't confirm your payment. If you were charged, please contact us with your reference: " +
                  transaction.reference
              );
            }
          } catch (err) {
            alert(
              "Payment verification failed. Please contact us with reference: " +
                transaction.reference
            );
          } finally {
            setBusy(false, "Submit Booking");
          }
        },
        onCancel: () => {
          setBusy(false, "Submit Booking");
        },
      });
    } catch (err) {
      alert("Something went wrong starting the payment. Please try again.");
      setBusy(false, "Submit Booking");
    }
  });
}

// Set minimum dates so no one can pick the past — or delivery before pickup
const pickupDateInput = document.getElementById("pickupDate");
const deliveryDateInput = document.getElementById("deliveryDate");
if (pickupDateInput) {
  const today = new Date().toISOString().split("T")[0];
  pickupDateInput.min = today;

  // Delivery can't be before today either, from the very first load
  if (deliveryDateInput) deliveryDateInput.min = today;

  pickupDateInput.addEventListener("change", function () {
    if (deliveryDateInput && this.value) {
      deliveryDateInput.min = this.value;
      if (deliveryDateInput.value && deliveryDateInput.value < this.value) {
        deliveryDateInput.value = this.value;
      }
    }
  });
}
