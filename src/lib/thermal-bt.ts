/**
 * Direct Web Bluetooth ESC/POS Thermal Receipt Printer (58mm / 80mm).
 * Works on Chrome Android, Chrome Desktop, and Edge with standard Bluetooth thermal printers
 * (e.g. Eppos, Panda, VSC, BellaV, RPP02N, MPT-II, Xprinter).
 */

import { PAYMENT_LABELS, orderSubtotal, rp, type PosCardInfo, type PosOrder } from "./pos";

// Common GATT service UUIDs used by 58mm/80mm BLE thermal printers
const PRINTER_SERVICES = [
  "000018f0-0000-1000-8000-00805f9b34fb",
  "e7810a71-73ae-499d-8c15-faa9aef0c3f2",
  "49535343-fe7d-4ae5-8fa9-9fafd205e455",
  "0000ffe0-0000-1000-8000-00805f9b34fb",
  "0000ff00-0000-1000-8000-00805f9b34fb",
];

// Minimal Web Bluetooth typing to avoid adding extra global @types packages
interface BtCharacteristic {
  properties: { write?: boolean; writeWithoutResponse?: boolean };
  writeValue(data: BufferSource): Promise<void>;
  writeValueWithoutResponse?(data: BufferSource): Promise<void>;
}

interface BtService {
  getCharacteristics(): Promise<BtCharacteristic[]>;
}

interface BtServer {
  connected: boolean;
  connect(): Promise<BtServer>;
  getPrimaryServices(): Promise<BtService[]>;
}

interface BtDevice {
  name?: string;
  gatt?: BtServer;
}

interface NavigatorWithBluetooth extends Navigator {
  bluetooth?: {
    requestDevice(options: {
      acceptAllDevices?: boolean;
      optionalServices?: string[];
    }): Promise<BtDevice>;
  };
}

let cachedChar: BtCharacteristic | null = null;
let cachedDeviceName = "";

export function isBluetoothPrintSupported(): boolean {
  if (typeof navigator === "undefined") return false;
  return Boolean((navigator as NavigatorWithBluetooth).bluetooth);
}

export function getConnectedBluetoothPrinterName(): string {
  return cachedDeviceName;
}

function sanitizeAscii(text: string): string {
  return String(text || "")
    .normalize("NFKD")
    .replace(/[^\x20-\x7E\n]/g, "")
    .trim();
}

function padRow(left: string, right: string, width: number): string {
  const l = sanitizeAscii(left);
  const r = sanitizeAscii(right);
  const space = Math.max(1, width - l.length - r.length);
  if (l.length + r.length + 1 > width) {
    const trimmedL = l.slice(0, Math.max(4, width - r.length - 1));
    return `${trimmedL} ${r}\n`;
  }
  return `${l}${" ".repeat(space)}${r}\n`;
}

function buildEscPosBytes(order: PosOrder, card: PosCardInfo): Uint8Array {
  const cols = card.receiptPaperWidth === 80 ? 48 : 32;
  const line = "-".repeat(cols) + "\n";
  const encoder = new TextEncoder();
  const chunks: Uint8Array[] = [];

  const push = (bytes: number[] | string) => {
    if (typeof bytes === "string") {
      chunks.push(encoder.encode(bytes));
    } else {
      chunks.push(new Uint8Array(bytes));
    }
  };

  const ESC = 0x1b;
  const GS = 0x1d;

  // Initialize printer
  push([ESC, 0x40]);
  // Center align + Bold + Double height for store name
  push([ESC, 0x61, 0x01]);
  push([ESC, 0x45, 0x01]);
  push(`${sanitizeAscii(card.businessName || "TapTic")}\n`);
  push([ESC, 0x45, 0x00]);

  if (card.address) push(`${sanitizeAscii(card.address)}\n`);
  if (card.whatsappNumber) push(`WA: ${sanitizeAscii(card.whatsappNumber)}\n`);

  // Left align
  push([ESC, 0x61, 0x00]);
  push(line);

  const dt = new Date(order.createdAt).toLocaleString("id-ID", {
    day: "2-digit",
    month: "2-digit",
    year: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });

  push(padRow("Kode", order.orderCode, cols));
  push(padRow("Tanggal", dt, cols));
  push(padRow("Pelanggan", order.customerName || "Pelanggan", cols));
  push(
    padRow(
      "Tipe",
      order.orderType === "TAKEAWAY"
        ? "Bawa Pulang"
        : order.tableNumber
        ? `Meja ${order.tableNumber}`
        : "Dine In",
      cols
    )
  );
  if (order.cashierName) push(padRow("Kasir", order.cashierName, cols));
  push(line);

  for (const item of order.items) {
    push(`${sanitizeAscii(item.productName)}\n`);
    push(padRow(`  ${item.quantity} x ${rp(item.price)}`, rp(item.subtotal), cols));
  }

  push(line);
  const sub = orderSubtotal(order);
  push(padRow("Subtotal", rp(sub), cols));
  if (order.discountAmount > 0) push(padRow("Diskon", `-${rp(order.discountAmount)}`, cols));
  if (order.serviceAmount > 0) push(padRow("Service", rp(order.serviceAmount), cols));
  if (order.taxAmount > 0) push(padRow("Pajak", rp(order.taxAmount), cols));
  if (order.uniqueCode > 0) push(padRow("Kode Unik", `+${rp(order.uniqueCode)}`, cols));

  push([ESC, 0x45, 0x01]);
  push(padRow("TOTAL", rp(order.totalAmount), cols));
  push([ESC, 0x45, 0x00]);

  push(padRow("Bayar", PAYMENT_LABELS[order.paymentMethod] || order.paymentMethod, cols));
  if (order.paymentMethod === "CASH" && order.cashReceived > 0) {
    push(padRow("Tunai", rp(order.cashReceived), cols));
    push(padRow("Kembali", rp(order.changeAmount), cols));
  }

  push(line);
  push([ESC, 0x61, 0x01]);
  push(`${sanitizeAscii(card.receiptFooter || "Terima kasih!")}\n\n\n`);
  // Partial cut (ignored safely on printers without auto-cutter)
  push([GS, 0x56, 0x41, 0x03]);

  const totalLen = chunks.reduce((sum, c) => sum + c.length, 0);
  const out = new Uint8Array(totalLen);
  let offset = 0;
  for (const c of chunks) {
    out.set(c, offset);
    offset += c.length;
  }
  return out;
}

async function ensurePrinterCharacteristic(): Promise<BtCharacteristic> {
  if (cachedChar) return cachedChar;

  const nav = navigator as NavigatorWithBluetooth;
  if (!nav.bluetooth) {
    throw new Error(
      "Browser ini belum mendukung Web Bluetooth. Gunakan Chrome di Android atau PC/Laptop."
    );
  }

  const device = await nav.bluetooth.requestDevice({
    acceptAllDevices: true,
    optionalServices: PRINTER_SERVICES,
  });

  if (!device.gatt) {
    throw new Error("Perangkat Bluetooth tidak mendukung GATT.");
  }

  const server = await device.gatt.connect();
  const services = await server.getPrimaryServices();

  for (const service of services) {
    try {
      const chars = await service.getCharacteristics();
      const writable = chars.find(
        (c) => c.properties?.writeWithoutResponse || c.properties?.write
      );
      if (writable) {
        cachedChar = writable;
        cachedDeviceName = device.name || "Printer Bluetooth";
        return writable;
      }
    } catch {
      // Skip unreadable service
    }
  }

  throw new Error(
    "Printer Bluetooth terhubung, tetapi karakteristik cetak tidak ditemukan. Pastikan perangkat adalah printer thermal BLE."
  );
}

export function disconnectBluetoothPrinter() {
  cachedChar = null;
  cachedDeviceName = "";
}

export async function printReceiptBluetooth(order: PosOrder, card: PosCardInfo): Promise<string> {
  const bytes = buildEscPosBytes(order, card);
  let char: BtCharacteristic;
  try {
    char = await ensurePrinterCharacteristic();
  } catch (err) {
    cachedChar = null;
    cachedDeviceName = "";
    throw err;
  }

  // Send in small BLE MTU chunks (100 bytes) for broad printer compatibility
  const CHUNK_SIZE = 100;
  try {
    for (let i = 0; i < bytes.length; i += CHUNK_SIZE) {
      const slice = bytes.slice(i, i + CHUNK_SIZE);
      if (char.properties.writeWithoutResponse && char.writeValueWithoutResponse) {
        await char.writeValueWithoutResponse(slice);
      } else {
        await char.writeValue(slice);
      }
      await new Promise((r) => setTimeout(r, 25));
    }
  } catch (err) {
    // Reset cached characteristic on disconnect so next attempt reconnects cleanly
    cachedChar = null;
    cachedDeviceName = "";
    throw err;
  }

  return cachedDeviceName || "Printer Bluetooth";
}

/**
 * Triggers 1-tap Classic Bluetooth thermal printing on Android via the free RawBT app
 * (`rawbt:base64,...` intent scheme) using the exact same ESC/POS bytes.
 */
export function printReceiptRawBt(order: PosOrder, card: PosCardInfo): void {
  if (typeof window === "undefined") return;
  const bytes = buildEscPosBytes(order, card);
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  const base64 = btoa(binary);
  window.location.href = `rawbt:base64,${base64}`;
}
