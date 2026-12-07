export interface WifiNetworkItem {
  id: string;
  label: string;
  ssid: string;
  password: string;
  security: "WPA" | "WEP" | "nopass";
}

function normalizeSecurity(sec: unknown): "WPA" | "WEP" | "nopass" {
  if (sec === "WEP" || sec === "nopass") return sec;
  return "WPA";
}

/**
 * Parse Card.wifiList JSON string into WifiNetworkItem[], with seamless fallback
 * to legacy single-Wi-Fi columns (wifiSsid, wifiPassword, wifiSecurity).
 */
export function parseWifiNetworks(
  wifiListRaw: string | null | undefined,
  fallbackSsid?: string | null,
  fallbackPassword?: string | null,
  fallbackSecurity?: string | null
): WifiNetworkItem[] {
  if (wifiListRaw && wifiListRaw.trim()) {
    try {
      const parsed = JSON.parse(wifiListRaw);
      if (Array.isArray(parsed)) {
        const cleaned: WifiNetworkItem[] = parsed
          .filter((x) => x && typeof x === "object")
          .map((x, idx) => ({
            id: typeof x.id === "string" && x.id.trim() ? x.id.trim() : `wifi-${idx + 1}`,
            label: typeof x.label === "string" ? x.label.trim().slice(0, 60) : "",
            ssid: typeof x.ssid === "string" ? x.ssid.trim().slice(0, 80) : "",
            password: typeof x.password === "string" ? x.password.slice(0, 80) : "",
            security: normalizeSecurity(x.security),
          }))
          .filter((x) => x.ssid.length > 0);
        if (cleaned.length > 0) return cleaned.slice(0, 10);
      }
    } catch {
      // fall back to legacy columns
    }
  }

  const ssid = (fallbackSsid || "").trim();
  if (ssid) {
    return [
      {
        id: "wifi-1",
        label: "",
        ssid,
        password: fallbackPassword || "",
        security: normalizeSecurity(fallbackSecurity),
      },
    ];
  }
  return [];
}

export function serializeWifiNetworks(items: WifiNetworkItem[] | undefined | null): string | null {
  if (!Array.isArray(items)) return null;
  const cleaned = items
    .map((x, idx) => ({
      id: (x.id || `wifi-${idx + 1}`).trim(),
      label: (x.label || "").trim().slice(0, 60),
      ssid: (x.ssid || "").trim().slice(0, 80),
      password: (x.password || "").slice(0, 80),
      security: normalizeSecurity(x.security),
    }))
    .filter((x) => x.ssid.length > 0)
    .slice(0, 10);

  return cleaned.length > 0 ? JSON.stringify(cleaned) : null;
}
