import { salesService } from "@/lib/services/salesService";

// Stock batches per product, in expiry order, and their quantities.
const batches: Record<string, string[]> = { pA: ["a1"], pB: ["b1", "b2"] };
const stock: Record<string, number> = { a1: 5, b1: 1, b2: 10 };
const writes: Record<string, number> = {};

jest.mock("@/lib/firebase", () => ({ db: {} }));
jest.mock("firebase/firestore", () => ({
  collection: jest.fn(() => ({})),
  doc: jest.fn((...args: unknown[]) => ({ id: args.length > 1 ? args[args.length - 1] : "sale1" })),
  where: jest.fn((field: string, _op: string, value: string) => ({ field, value })),
  query: jest.fn((_col: unknown, ...cs: { field?: string; value?: string }[]) => ({
    productId: cs.find((c) => c?.field === "productId")?.value,
  })),
  orderBy: jest.fn(() => ({})),
  limit: jest.fn(),
  serverTimestamp: jest.fn(() => "ts"),
  Timestamp: {},
  getDoc: jest.fn(),
  getDocs: jest.fn(async (q: { productId: string }) => ({
    docs: (batches[q.productId] || []).map((id) => ({ id })),
  })),
  runTransaction: jest.fn(async (_db: unknown, fn: (tx: unknown) => Promise<void>) => {
    let wrote = false;
    const tx = {
      get: async (ref: { id: string }) => {
        // Same rule as real Firestore.
        if (wrote) throw new Error("Firestore transactions require all reads to be executed before all writes.");
        return { exists: () => true, data: () => ({ quantity: stock[ref.id] }) };
      },
      update: (ref: { id: string }, d: { quantity: number }) => {
        wrote = true;
        writes[ref.id] = d.quantity;
      },
      set: () => {
        wrote = true;
      },
    };
    await fn(tx);
  }),
}));

const sale = (items: { productId: string; quantity: number }[]) => ({
  branchId: "br1",
  cashierId: "u1",
  cashierName: "Cashier",
  items: items.map((i) => ({ ...i, productName: i.productId, unitPrice: 100, lineTotal: 100 * i.quantity })),
  subtotal: 0,
  tax: 0,
  total: 0,
  paymentMethod: "cash" as const,
});

describe("salesService.createSale", () => {
  beforeEach(() => Object.keys(writes).forEach((k) => delete writes[k]));

  it("sells several products in one sale (all reads before writes)", async () => {
    await salesService.createSale("org1", sale([{ productId: "pA", quantity: 2 }, { productId: "pB", quantity: 3 }]));
    expect(writes).toEqual({ a1: 3, b1: 0, b2: 8 });
  });

  it("refuses a sale with too little stock", async () => {
    await expect(
      salesService.createSale("org1", sale([{ productId: "pA", quantity: 6 }]))
    ).rejects.toThrow("Insufficient stock for pA.");
    expect(writes).toEqual({});
  });
});
