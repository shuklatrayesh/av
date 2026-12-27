import { z } from "zod";
import { isValidPhone } from "../domain/calculations";

export const publicEnquirySchema = z.object({
  customerName: z.string().trim().min(2, "Please enter your name.").max(120),
  businessName: z.string().trim().max(160).optional().default(""),
  phone: z
    .string()
    .trim()
    .refine((v) => isValidPhone(v), "Please enter a valid Indian or international mobile number."),
  email: z
    .string()
    .trim()
    .email("Please enter a valid email address.")
    .optional()
    .or(z.literal("")),
  serviceId: z.string().trim().optional(),
  serviceName: z.string().trim().min(2, "Please select a service.").max(120),
  preferredDate: z.string().trim().optional().or(z.literal("")),
  preferredTime: z.string().trim().max(60).optional().or(z.literal("")),
  dateUndecided: z.boolean().optional().default(false),
  location: z.string().trim().max(200).optional().default(""),
  approxBudget: z.string().trim().max(100).optional().default(""),
  requirements: z.string().trim().max(2000).optional().default(""),
  preferredContact: z.enum(["whatsapp", "phone", "email"]).optional().default("whatsapp"),
  referenceId: z.string().trim().max(120).optional().default(""),
  referenceTitle: z.string().trim().max(200).optional().default(""),
  privacyConsent: z.literal(true, {
    errorMap: () => ({ message: "Please agree so AV Films can contact you about this enquiry." }),
  }),
  // Honeypot anti-spam field (must stay empty)
  website_url: z.string().max(0).optional().or(z.literal("")),
});

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address."),
  password: z.string().min(4, "Enter your password."),
});

export const paymentSchema = z.object({
  clientId: z.string().min(1),
  projectId: z.string().min(1),
  amountRupees: z.number().finite().refine((v) => v !== 0, "Amount cannot be zero."),
  kind: z.enum(["advance", "partial", "installment", "final", "refund", "adjustment", "credit"]),
  method: z.enum(["upi", "qr_code", "cash", "bank_transfer", "payment_link", "other"]),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  reference: z.string().max(120).optional().default(""),
  screenshotUrl: z.string().max(500).optional().default(""),
  verificationStatus: z.enum(["recorded", "pending_verification", "verified"]).optional(),
  privateNote: z.string().max(1000).optional().default(""),
  allowDuplicate: z.boolean().optional().default(false),
});

export const expenseSchema = z.object({
  projectId: z.string().optional().or(z.literal("")),
  category: z.enum([
    "travel",
    "fuel",
    "equipment_rental",
    "camera_rental",
    "assistants",
    "freelance_editors",
    "studio_rental",
    "props",
    "food",
    "software_subscriptions",
    "printing",
    "marketing",
    "miscellaneous",
  ]),
  title: z.string().trim().min(2).max(160),
  amountRupees: z.number().positive("Amount must be greater than zero."),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  receiptUrl: z.string().max(500).optional().default(""),
  notes: z.string().max(1000).optional().default(""),
});

export const clientSchema = z.object({
  name: z.string().trim().min(2).max(120),
  businessName: z.string().trim().max(160).optional().default(""),
  phone: z.string().trim().refine((v) => isValidPhone(v), "Invalid phone number."),
  whatsapp: z.string().trim().optional().default(""),
  email: z.string().trim().email().optional().or(z.literal("")),
  address: z.string().trim().max(300).optional().default(""),
  preferredContact: z.enum(["whatsapp", "phone", "email"]).optional().default("whatsapp"),
  specialRequirements: z.string().max(1000).optional().default(""),
  privateNotes: z.string().max(1500).optional().default(""),
});
