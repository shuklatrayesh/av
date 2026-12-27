import {
  calculateDeliverableLine,
  calculateProjectFinancials,
  detectScheduleConflicts,
  formatINR,
  isValidPhone,
  normalizePhone,
  rupeesToPaise,
} from "../src/lib/domain/calculations.ts";
import assert from "node:assert/strict";
import { describe, it } from "node:test";

describe("Money & INR helpers", () => {
  it("converts rupees to integer paise cleanly without float drift", () => {
    assert.equal(rupeesToPaise(800), 80000);
    assert.equal(rupeesToPaise("1,250.50"), 125050);
    assert.equal(formatINR(960000), "₹9,600");
    assert.equal(formatINR(12500000), "₹1,25,000");
  });
});

describe("Phone normalization & validation", () => {
  it("accepts Indian 10-digit, +91, 0-prefixed, and international numbers", () => {
    assert.equal(isValidPhone("87673 36032"), true);
    assert.equal(isValidPhone("+91 75172 18149"), true);
    assert.equal(isValidPhone("08767336032"), true);
    assert.equal(isValidPhone("+44 7700 900123"), true);
    assert.equal(isValidPhone("12345"), false);
    assert.equal(normalizePhone("+91 87673 36032"), "918767336032");
    assert.equal(normalizePhone("8767336032"), "918767336032");
  });
});

describe("Deliverable & pricing example from spec", () => {
  it("calculates 10 reels @ ₹800 + 2 approved chargeable extras - ₹3,000 paid = ₹6,600 balance", () => {
    const line = {
      id: "dl_1",
      projectId: "proj_1",
      name: "Instagram Reels",
      unitLabel: "reel",
      pricingModel: "per_reel" as const,
      includedQuantity: 10,
      ratePerUnitPaise: 80000, // ₹800
      capturedQuantity: 28, // RAW clips must NEVER auto-bill
      editingCompletedQuantity: 12,
      approvedQuantity: 12,
      deliveredQuantity: 7,
      additionalRequestedQuantity: 2,
      approvedChargeableExtraQuantity: 2,
      updatedAt: "2026-12-27T00:00:00Z",
    };

    const lineSummary = calculateDeliverableLine(line);
    assert.equal(lineSummary.includedBasePaise, 800000);
    assert.equal(lineSummary.approvedExtrasPaise, 160000);
    assert.equal(lineSummary.totalLinePaise, 960000);
    assert.equal(lineSummary.remainingTotal, 5);

    const project = {
      id: "proj_1",
      clientId: "cli_1",
      name: "Restaurant Monthly Reels",
      serviceName: "Instagram Reels",
      status: "editing" as const,
      pricingModel: "per_reel" as const,
      baseAgreedAmountPaise: 800000,
      discountPaise: 0,
      paymentMilestones: [{ id: "m1", label: "Final", amountPaise: 960000, dueDate: "2026-12-30" }],
      deliveryLinks: [],
      createdAt: "2026-12-01T00:00:00Z",
      updatedAt: "2026-12-27T00:00:00Z",
    };

    const payments = [
      {
        id: "pay_1",
        clientId: "cli_1",
        projectId: "proj_1",
        amountPaise: 300000,
        kind: "advance" as const,
        method: "upi" as const,
        date: "2026-12-02",
        verificationStatus: "verified" as const,
        createdAt: "2026-12-02T00:00:00Z",
      },
    ];

    const fin = calculateProjectFinancials({
      project,
      deliverableLines: [line],
      adjustments: [],
      payments,
      expenses: [],
      asOfDate: "2026-12-27",
    });

    assert.equal(fin.originalAgreedPaise, 800000);
    assert.equal(fin.approvedDeliverableExtrasPaise, 160000);
    assert.equal(fin.updatedTotalPaise, 960000);
    assert.equal(fin.amountReceivedPaise, 300000);
    assert.equal(fin.balanceDuePaise, 660000);
    assert.equal(fin.paymentState, "partially_paid");
    assert.equal(fin.overdueAmountPaise, 0);
  });

  it("tracks overpayments as negative balance / credit rather than clamping to 0", () => {
    const fin = calculateProjectFinancials({
      project: {
        id: "p2",
        clientId: "c1",
        name: "Product Stills",
        serviceName: "Product Photography",
        status: "completed",
        pricingModel: "fixed",
        baseAgreedAmountPaise: 500000,
        discountPaise: 0,
        paymentMilestones: [],
        deliveryLinks: [],
        createdAt: "2026-12-01T00:00:00Z",
        updatedAt: "2026-12-01T00:00:00Z",
      },
      deliverableLines: [],
      adjustments: [],
      payments: [
        {
          id: "pay2",
          clientId: "c1",
          projectId: "p2",
          amountPaise: 600000,
          kind: "final",
          method: "upi",
          date: "2026-12-05",
          verificationStatus: "verified",
          createdAt: "2026-12-05T00:00:00Z",
        },
      ],
      expenses: [
        {
          id: "ex1",
          projectId: "p2",
          category: "props",
          title: "Ceramic props",
          amountPaise: 80000,
          date: "2026-12-03",
          createdAt: "2026-12-03T00:00:00Z",
        },
      ],
    });
    assert.equal(fin.balanceDuePaise, -100000);
    assert.equal(fin.overpaymentCreditPaise, 100000);
    assert.equal(fin.paymentState, "overpaid");
    assert.equal(fin.projectMarginPaise, 420000);
    assert.equal(fin.actualCashNetPaise, 520000);
  });
});

describe("Schedule conflict detection", () => {
  it("flags overlapping shoots including prep/travel buffers and ignores cancelled bookings", () => {
    const conflicts = detectScheduleConflicts({
      sessions: [{ id: "s1", date: "2026-12-28", startTime: "10:00", endTime: "13:00", travelMinutes: 30 }],
      existingBookings: [
        {
          id: "b1",
          clientId: "c1",
          projectName: "Morning Product Shoot",
          serviceName: "Product Photography",
          bookingType: "half_day",
          status: "confirmed",
          sessions: [{ id: "sb1", date: "2026-12-28", startTime: "08:00", endTime: "10:00" }],
          agreedAmountPaise: 500000,
          createdAt: "",
          updatedAt: "",
        },
        {
          id: "b2",
          clientId: "c2",
          projectName: "Cancelled Shoot",
          serviceName: "Wedding",
          bookingType: "full_day",
          status: "cancelled",
          sessions: [{ id: "sb2", date: "2026-12-28", startTime: "09:00", endTime: "18:00" }],
          agreedAmountPaise: 2000000,
          createdAt: "",
          updatedAt: "",
        },
      ],
      existingEvents: [],
    });
    assert.equal(conflicts.length, 1);
    assert.equal(conflicts[0].title, "Morning Product Shoot");
  });
});
