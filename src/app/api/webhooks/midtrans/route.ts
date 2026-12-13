import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  activateSubscriptionFromPayment,
  fetchMidtransTransactionStatus,
  isMidtransPaidStatus,
  verifyMidtransSignature,
} from "@/lib/midtrans";

export async function GET() {
  return NextResponse.json({ ok: true, service: "taptic-midtrans-webhook" });
}

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
    }

    const orderId = String(body.order_id || "").trim();
    const statusCode = String(body.status_code || "").trim();
    const grossAmount = String(body.gross_amount || "").trim();
    const signatureKey = String(body.signature_key || "").trim();
    let transactionStatus = String(body.transaction_status || "").trim();
    let fraudStatus = String(body.fraud_status || "").trim();
    let paymentType = String(body.payment_type || "").trim();

    // Handle Midtrans Dashboard "Tes URL notifikasi" ping safely (never mutates DB)
    if (orderId.startsWith("payment_notif_test_")) {
      return NextResponse.json({ ok: true, test: true });
    }

    if (!orderId || !statusCode || !grossAmount || !signatureKey) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const validSig = verifyMidtransSignature({
      orderId,
      statusCode,
      grossAmount,
      signatureKey,
    });

    const payment = await prisma.subscriptionPayment.findUnique({
      where: { orderId },
    });

    if (!payment) {
      if (!validSig) {
        return NextResponse.json({ error: "Invalid signature" }, { status: 403 });
      }
      // Return 200 OK for unknown order IDs so Midtrans doesn't retry endlessly
      return NextResponse.json({ ok: true, ignored: true });
    }

    // If merchant uses a custom Midtrans Server Key (Multi-Key), Midtrans signs webhooks
    // using the primary key. Instead of trusting the body, verify directly with Midtrans Status API.
    let verifiedAmount = Math.round(Number(grossAmount));
    if (!validSig) {
      const liveStatus = await fetchMidtransTransactionStatus(orderId);
      if (!liveStatus) {
        return NextResponse.json({ error: "Invalid signature" }, { status: 403 });
      }
      transactionStatus = liveStatus.transactionStatus || "";
      fraudStatus = liveStatus.fraudStatus || "";
      paymentType = liveStatus.paymentType || paymentType;
      verifiedAmount = liveStatus.grossAmount;
    }

    if (isMidtransPaidStatus(transactionStatus, fraudStatus)) {
      if (verifiedAmount !== payment.amount) {
        console.error("Midtrans amount mismatch:", { orderId, verifiedAmount, expected: payment.amount });
        return NextResponse.json({ error: "Amount mismatch" }, { status: 400 });
      }
      await activateSubscriptionFromPayment(orderId, paymentType);
    } else if (["expire", "cancel", "deny"].includes(transactionStatus)) {
      if (payment.status === "PENDING") {
        await prisma.subscriptionPayment.update({
          where: { id: payment.id },
          data: {
            status: transactionStatus === "expire" ? "EXPIRED" : "FAILED",
            paymentType,
          },
        });
      }
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Midtrans webhook error:", err);
    return NextResponse.json({ error: "Webhook processing failed" }, { status: 500 });
  }
}
