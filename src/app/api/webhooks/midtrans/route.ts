import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  activateSubscriptionFromPayment,
  isMidtransPaidStatus,
  verifyMidtransSignature,
} from "@/lib/midtrans";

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
    const transactionStatus = String(body.transaction_status || "").trim();
    const fraudStatus = String(body.fraud_status || "").trim();
    const paymentType = String(body.payment_type || "").trim();

    if (!orderId || !statusCode || !grossAmount || !signatureKey) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const valid = verifyMidtransSignature({
      orderId,
      statusCode,
      grossAmount,
      signatureKey,
    });
    if (!valid) {
      return NextResponse.json({ error: "Invalid signature" }, { status: 403 });
    }

    const payment = await prisma.subscriptionPayment.findUnique({
      where: { orderId },
    });

    // Return 200 OK even for unknown order IDs (e.g. Midtrans test pings) so Midtrans doesn't retry endlessly
    if (!payment) {
      return NextResponse.json({ ok: true, ignored: true });
    }

    if (isMidtransPaidStatus(transactionStatus, fraudStatus)) {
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
