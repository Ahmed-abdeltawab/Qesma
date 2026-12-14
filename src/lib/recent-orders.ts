"use client";

export interface RecentTrackedOrder {
  orderCode: string;
  trackingToken: string;
  planName: string;
  tierLabel: string;
  savedAt: number;
}

const RECENT_ORDERS_KEY = "qisma_recent_orders";
const RECENT_ORDERS_EVENT = "qisma-recent-orders-change";
const MAX_RECENT_ORDERS = 8;
const EMPTY_RECENT_ORDERS: RecentTrackedOrder[] = [];

let cachedRaw: string | null = null;
let cachedParsed: RecentTrackedOrder[] = EMPTY_RECENT_ORDERS;

function isValidRecentOrder(item: unknown): item is RecentTrackedOrder {
  if (!item || typeof item !== "object") return false;
  const candidate = item as Record<string, unknown>;
  return (
    typeof candidate.orderCode === "string" &&
    candidate.orderCode.length > 0 &&
    typeof candidate.trackingToken === "string" &&
    candidate.trackingToken.length >= 16 &&
    typeof candidate.planName === "string" &&
    candidate.planName.length > 0 &&
    typeof candidate.tierLabel === "string" &&
    candidate.tierLabel.length > 0 &&
    typeof candidate.savedAt === "number" &&
    Number.isFinite(candidate.savedAt)
  );
}

function readStoredRecentOrders(): RecentTrackedOrder[] {
  if (typeof window === "undefined") {
    return EMPTY_RECENT_ORDERS;
  }

  try {
    const raw = window.localStorage.getItem(RECENT_ORDERS_KEY);
    if (!raw) {
      cachedRaw = null;
      cachedParsed = EMPTY_RECENT_ORDERS;
      return EMPTY_RECENT_ORDERS;
    }

    if (raw === cachedRaw) {
      return cachedParsed;
    }

    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      cachedRaw = raw;
      cachedParsed = EMPTY_RECENT_ORDERS;
      return EMPTY_RECENT_ORDERS;
    }

    const valid = parsed
      .filter(isValidRecentOrder)
      .sort((a, b) => b.savedAt - a.savedAt)
      .slice(0, MAX_RECENT_ORDERS);

    cachedRaw = raw;
    cachedParsed = valid.length > 0 ? valid : EMPTY_RECENT_ORDERS;
    return cachedParsed;
  } catch {
    return EMPTY_RECENT_ORDERS;
  }
}

function writeStoredRecentOrders(items: RecentTrackedOrder[]): void {
  if (typeof window === "undefined") return;

  try {
    const normalized = items
      .slice()
      .sort((a, b) => b.savedAt - a.savedAt)
      .slice(0, MAX_RECENT_ORDERS);

    if (normalized.length === 0) {
      window.localStorage.removeItem(RECENT_ORDERS_KEY);
      cachedRaw = null;
      cachedParsed = EMPTY_RECENT_ORDERS;
    } else {
      const serialized = JSON.stringify(normalized);
      window.localStorage.setItem(RECENT_ORDERS_KEY, serialized);
      cachedRaw = serialized;
      cachedParsed = normalized;
    }

    window.dispatchEvent(new Event(RECENT_ORDERS_EVENT));
  } catch {
    // Ignore storage quota or private-mode access errors
  }
}

export function subscribeRecentOrders(callback: () => void): () => void {
  if (typeof window === "undefined") {
    return () => {};
  }

  const handleStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === RECENT_ORDERS_KEY) {
      callback();
    }
  };
  const handleCustom = () => callback();

  window.addEventListener("storage", handleStorage);
  window.addEventListener(RECENT_ORDERS_EVENT, handleCustom);
  return () => {
    window.removeEventListener("storage", handleStorage);
    window.removeEventListener(RECENT_ORDERS_EVENT, handleCustom);
  };
}

export function getRecentOrdersSnapshot(): RecentTrackedOrder[] {
  return readStoredRecentOrders();
}

export function getServerRecentOrdersSnapshot(): RecentTrackedOrder[] {
  return EMPTY_RECENT_ORDERS;
}

export function saveRecentOrder(
  entry: Omit<RecentTrackedOrder, "savedAt"> & { savedAt?: number }
): void {
  saveRecentOrders([entry]);
}

export function saveRecentOrders(
  entries: Array<Omit<RecentTrackedOrder, "savedAt"> & { savedAt?: number }>
): void {
  if (typeof window === "undefined" || entries.length === 0) return;

  const now = Date.now();
  const existing = readStoredRecentOrders();
  const byToken = new Map<string, RecentTrackedOrder>();

  for (const item of existing) {
    byToken.set(item.trackingToken, item);
  }

  for (let index = 0; index < entries.length; index += 1) {
    const entry = entries[index];
    if (!entry.trackingToken || !entry.orderCode) continue;
    const prev = byToken.get(entry.trackingToken);
    const savedAt = entry.savedAt ?? prev?.savedAt ?? now - index;
    byToken.set(entry.trackingToken, {
      orderCode: entry.orderCode,
      trackingToken: entry.trackingToken,
      planName: entry.planName,
      tierLabel: entry.tierLabel,
      savedAt: Math.max(savedAt, prev?.savedAt ?? 0),
    });
  }

  writeStoredRecentOrders(Array.from(byToken.values()));
}

export function removeRecentOrder(trackingToken: string): void {
  if (typeof window === "undefined") return;
  const filtered = readStoredRecentOrders().filter(
    (item) => item.trackingToken !== trackingToken
  );
  writeStoredRecentOrders(filtered);
}
