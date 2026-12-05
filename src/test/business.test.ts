import { describe, expect, it } from "vitest";
import { businessFee, createBusinessCharge, saveBusinessProfile, type BusinessProfile } from "@/components/venmo/business";
import { applyTransaction, completeOutgoingRequest, EMPTY_WALLET, parseWallet, removeRequest } from "@/components/venmo/wallet";

const profile: BusinessProfile = { name: "River Studio", username: "river-studio", about: "Design", category: "Professional Services", subcategory: "Website Design", photoPath: null, coverPath: null, contactInstructions: "", gallery: [], tipsOn: false, tips: [15, 20, 25], createdAt: "2026-12-05T08:44:00Z" };
const request = { id: "charge", counterparty: "Customer", cents: 10000, note: "Design", privacy: "Public" as const, at: "2026-12-05T08:44:00Z" };

describe("Business account persistence and isolation", () => {
  it("keeps business charges separate from the personal balance and requests", () => {
    const wallet = createBusinessCharge(saveBusinessProfile({ ...EMPTY_WALLET, balance: 5000 }, profile), request);
    expect(wallet.balance).toBe(5000);
    expect(wallet.requests).toHaveLength(0);
    expect(wallet.business?.ledger.requests).toHaveLength(1);
    expect(wallet.business?.ledger.balance).toBe(0);
  });
  it("never schedules an automatic payment for a charge preview", () => {
    const wallet = createBusinessCharge(saveBusinessProfile(EMPTY_WALLET, profile), request);
    expect(wallet.business?.ledger.requests[0]).not.toHaveProperty("respondAt");
  });
  it("preserves the business ledger when a profile or tip setting is edited", () => {
    const start = createBusinessCharge(saveBusinessProfile(EMPTY_WALLET, profile), request);
    const edited = saveBusinessProfile(start, { ...profile, name: "River Designs", tipsOn: true, tips: [10, 18, 22] });
    const restored = parseWallet(JSON.stringify(edited));
    expect(restored.business?.profile.name).toBe("River Designs");
    expect(restored.business?.profile.tips).toEqual([10, 18, 22]);
    expect(restored.business?.ledger.requests[0]?.id).toBe("charge");
  });
  it("canceling a charge leaves the balance unchanged", () => {
    const wallet = createBusinessCharge(saveBusinessProfile(EMPTY_WALLET, profile), request);
    const ledger = wallet.business?.ledger;
    if (!ledger) throw new Error("Missing business");
    const canceled = removeRequest(ledger, request.id);
    expect(canceled.requests).toHaveLength(0);
    expect(canceled.balance).toBe(0);
  });
});

describe("Business receipt fee", () => {
  it("charges 1.9% plus $0.10 on a $100 receipt", () => expect(businessFee(10000)).toBe(200));
  it("charges $0.12 at the $1 minimum", () => expect(businessFee(100)).toBe(12));
  it("does not charge a fee below $1", () => expect(businessFee(99)).toBe(0));
  it("deducts the fee from a received charge before crediting its ledger", () => {
    const start = createBusinessCharge(saveBusinessProfile(EMPTY_WALLET, profile), request);
    const ledger = start.business?.ledger;
    if (!ledger) throw new Error("Missing business");
    const paid = completeOutgoingRequest(ledger, request.id, "paid", request.at, businessFee(request.cents));
    expect(paid.balance).toBe(9800);
    expect(paid.transactions[0]?.fee).toBe(200);
    expect(paid.requests).toHaveLength(0);
  });
  it("still prevents a business ledger becoming negative", () => {
    const start = { ...EMPTY_WALLET, balance: 100 };
    expect(applyTransaction(start, { id: "send", kind: "payment", cents: 101, fromBalance: true, counterparty: "Customer", at: request.at })).toBe(start);
  });
});