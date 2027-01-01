import { setDoc } from "firebase/firestore";
import { userService } from "@/lib/services/userService";

jest.mock("@/lib/firebase", () => ({ db: {} }));
jest.mock("firebase/firestore", () => ({
  doc: jest.fn(() => ({})),
  setDoc: jest.fn(() => Promise.resolve()),
  serverTimestamp: jest.fn(() => "ts"),
}));

describe("userService.createOrgUserProfile", () => {
  const base = {
    userId: "u1",
    email: "owner@example.com",
    name: "Owner",
    role: "owner" as const,
    assignedOutletIds: [],
    status: "active" as const,
    createdAt: new Date(),
  };

  beforeEach(() => jest.clearAllMocks());

  it("does not write an undefined invitedBy for the owner (Firestore rejects undefined)", async () => {
    await userService.createOrgUserProfile("org1", base);
    const written = (setDoc as jest.Mock).mock.calls[0][1];
    expect(written).not.toHaveProperty("invitedBy");
    expect(Object.values(written)).not.toContain(undefined);
  });

  it("keeps invitedBy for invited staff", async () => {
    await userService.createOrgUserProfile("org1", { ...base, role: "cashier", invitedBy: "u0" });
    expect((setDoc as jest.Mock).mock.calls[0][1].invitedBy).toBe("u0");
  });
});
