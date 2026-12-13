import Link from "next/link";
import { AlertCircle } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { generateDynamicQris } from "@/lib/qris";
import { maskPhone } from "@/lib/security";
import OrderTrackingView from "@/components/OrderTrackingView";

export const dynamic = "force-dynamic";

export default async function OrderStatusPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;

  const order = await prisma.order.findUnique({
    where: { orderCode: code.trim().toUpperCase() },
    include: {
      items: {
        select: {
          id: true,
          productName: true,
          price: true,
          quantity: true,
          subtotal: true,
        },
      },
      card: {
        select: {
          slug: true,
          customSlug: true,
          businessName: true,
          logoUrl: true,
          accentColor: true,
          whatsappNumber: true,
          qrisImageUrl: true,
          qrisPayload: true,
          bankName: true,
          bankAccountNumber: true,
          bankAccountHolder: true,
        },
      },
    },
  });

  if (!order) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 text-center">
        <div className="max-w-sm rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
          <AlertCircle className="mx-auto h-12 w-12 text-slate-400" />
          <h1 className="mt-4 text-lg font-bold text-slate-900">Pesanan Tidak Ditemukan</h1>
          <p className="mt-2 text-xs text-slate-500">
            Kode pesanan <span className="font-mono font-bold">{code}</span> tidak ditemukan.
          </p>
          <Link
            href="/"
            className="mt-5 inline-block rounded-xl bg-slate-900 px-5 py-2.5 text-xs font-semibold text-white"
          >
            Kembali ke Beranda
          </Link>
        </div>
      </div>
    );
  }

  const dynamicQris =
    order.paymentMethod === "QRIS" && order.card.qrisPayload
      ? generateDynamicQris(order.card.qrisPayload, order.totalAmount)
      : null;

  return (
    <OrderTrackingView
      initialOrder={{
        id: order.id,
        orderCode: order.orderCode,
        orderType: order.orderType,
        customerName: order.customerName,
        customerPhone: maskPhone(order.customerPhone),
        tableNumber: order.tableNumber,
        notes: order.notes,
        paymentMethod: order.paymentMethod,
        uniqueCode: order.uniqueCode,
        subtotal: order.subtotal,
        discountAmount: order.discountAmount,
        serviceAmount: order.serviceAmount,
        taxAmount: order.taxAmount,
        totalAmount: order.totalAmount,
        status: order.status,
        paymentNotifiedAt: order.paymentNotifiedAt ? order.paymentNotifiedAt.toISOString() : null,
        createdAt: order.createdAt.toISOString(),
        updatedAt: order.updatedAt.toISOString(),
        items: order.items,
        card: {
          slug: order.card.customSlug || order.card.slug,
          businessName: order.card.businessName,
          logoUrl: order.card.logoUrl,
          accentColor: order.card.accentColor,
          whatsappNumber: order.card.whatsappNumber,
          qrisImageUrl: order.card.qrisImageUrl,
          bankName: order.card.bankName,
          bankAccountNumber: order.card.bankAccountNumber,
          bankAccountHolder: order.card.bankAccountHolder,
        },
      }}
      initialDynamicQris={dynamicQris}
    />
  );
}
