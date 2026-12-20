/**
 * Shared validation schemas (used by forms on the client AND re-checked on the server).
 * Never trust client-side validation alone.
 */
import { z } from "zod";

const CONTROL = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/;

const text = (min: number, max: number, label: string) =>
  z
    .string({ error: `${label} is required` })
    .trim()
    .min(min, min <= 1 ? `${label} is required` : `${label} must be at least ${min} characters`)
    .max(max, `${label} must be at most ${max} characters`)
    .refine((v) => !CONTROL.test(v), `${label} contains invalid characters`);

const optionalText = (max: number, label: string) =>
  z
    .string()
    .trim()
    .max(max, `${label} must be at most ${max} characters`)
    .refine((v) => !CONTROL.test(v), `${label} contains invalid characters`)
    .optional()
    .transform((v) => (v ? v : undefined));

export const nameSchema = text(2, 80, "Name").refine((v) => !/[<>{}]/.test(v), "Name contains invalid characters");

export const emailSchema = z
  .string({ error: "Email is required" })
  .trim()
  .toLowerCase()
  .max(191, "Email is too long")
  .pipe(z.email("Enter a valid email address"));

/** Indian mobile numbers. Normalised to +91XXXXXXXXXX. */
export const phoneSchema = z
  .string({ error: "Phone number is required" })
  .trim()
  .transform((v) => v.replace(/[\s()-]/g, ""))
  .refine((v) => /^(\+91|91|0)?[6-9]\d{9}$/.test(v), "Enter a valid 10-digit Indian mobile number")
  .transform((v) => `+91${v.slice(-10)}`);

export const pincodeSchema = z.string().trim().regex(/^[1-9]\d{5}$/, "Enter a valid 6-digit PIN code");

export const INDIAN_STATES = [
  "Andaman and Nicobar Islands", "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chandigarh",
  "Chhattisgarh", "Dadra and Nagar Haveli and Daman and Diu", "Delhi", "Goa", "Gujarat", "Haryana",
  "Himachal Pradesh", "Jammu and Kashmir", "Jharkhand", "Karnataka", "Kerala", "Ladakh", "Lakshadweep",
  "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya", "Mizoram", "Nagaland", "Odisha", "Puducherry",
  "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura", "Uttar Pradesh", "Uttarakhand",
  "West Bengal",
] as const;

export const id = z.coerce.number().int().positive();

// ── Storefront ───────────────────────────────────────────────

export const cartAddSchema = z.object({
  variantId: id,
  quantity: z.coerce.number().int().min(1).max(20),
});

export const cartUpdateSchema = z.object({
  variantId: id,
  quantity: z.coerce.number().int().min(0).max(20),
});

export const checkoutSchema = z.object({
  name: nameSchema,
  email: emailSchema,
  phone: phoneSchema,
  addressLine1: text(5, 200, "Address"),
  addressLine2: optionalText(200, "Address line 2"),
  city: text(2, 100, "City"),
  state: z.enum(INDIAN_STATES, { error: "Select your state" }),
  pincode: pincodeSchema,
  notes: optionalText(500, "Notes"),
  paymentMethod: z.enum(["RAZORPAY", "COD", "MANUAL"], { error: "Choose a payment method" }),
  acceptTerms: z.literal(true, { error: "Please accept the terms to continue" }),
  marketingConsent: z.boolean().default(false),
});
export type CheckoutInput = z.infer<typeof checkoutSchema>;

export const preorderSchema = z.object({
  name: nameSchema,
  email: emailSchema,
  phone: phoneSchema,
  city: optionalText(100, "City"),
  message: optionalText(500, "Message"),
  productIds: z.array(id).max(30).default([]),
  acceptPrivacy: z.literal(true, { error: "Please agree to the privacy policy" }),
  marketingConsent: z.boolean().default(false),
  website: z.string().max(0).optional(), // honeypot — must stay empty
});

export const contactSchema = z.object({
  type: z.enum(["GENERAL", "SUPPORT", "BUSINESS"]).default("GENERAL"),
  name: nameSchema,
  email: emailSchema,
  phone: z
    .union([z.literal(""), phoneSchema])
    .optional()
    .transform((v) => (v ? v : undefined)),
  company: optionalText(160, "Company"),
  subject: text(3, 160, "Subject"),
  message: text(10, 4000, "Message"),
  acceptPrivacy: z.literal(true, { error: "Please agree to the privacy policy" }),
  website: z.string().max(0).optional(), // honeypot
});

export const reviewSchema = z.object({
  productId: id,
  authorName: nameSchema,
  rating: z.coerce.number().int().min(1).max(5),
  title: optionalText(120, "Title"),
  body: text(10, 1000, "Review"),
  website: z.string().max(0).optional(),
});

export const analyticsEventSchema = z.object({
  sessionId: z.uuid(),
  visitorId: z.uuid(),
  type: z.enum(["PAGE_VIEW", "PRODUCT_VIEW", "ADD_TO_CART", "CHECKOUT_START"]),
  path: z.string().max(255).regex(/^\/[^\s]*$/),
  productId: id.optional(),
  referrer: z.string().max(500).optional(),
  utmSource: z.string().max(60).optional(),
});

// ── Admin ────────────────────────────────────────────────────

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Password is required").max(200),
});

export const passwordSchema = z
  .string()
  .min(12, "Use at least 12 characters")
  .max(200)
  .refine((v) => /[a-z]/.test(v) && /[A-Z]/.test(v) && /\d/.test(v), "Mix upper- and lower-case letters and numbers");

const slug = z
  .string()
  .trim()
  .toLowerCase()
  .min(2)
  .max(120)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers and hyphens");

const colour = z.string().regex(/^#[0-9a-fA-F]{6}$/, "Use a hex colour like #75432E");
const paise = z.coerce.number().int().min(0).max(10_000_000);

export const ART_VARIANTS = ["bomb", "coffee", "bar", "gift", "strawberry"] as const;

export const productInputSchema = z.object({
  name: text(2, 160, "Name"),
  slug,
  categoryId: id,
  shortDescription: text(5, 280, "Short description"),
  description: text(10, 8000, "Description"),
  pricePaise: paise.nullable(),
  allergenInfo: optionalText(2000, "Allergen info"),
  servingInstructions: optionalText(2000, "Serving instructions"),
  preparationSteps: optionalText(4000, "Preparation steps"),
  netWeight: optionalText(40, "Net weight"),
  shelfLife: optionalText(80, "Shelf life"),
  status: z.enum(["DRAFT", "ACTIVE", "ARCHIVED"]),
  isFeatured: z.boolean(),
  isDemo: z.boolean(),
  artVariant: z.enum(ART_VARIANTS),
  accentColor: colour,
  sortOrder: z.coerce.number().int().min(0).max(9999),
  ingredients: z.array(text(1, 120, "Ingredient")).max(60),
  allergens: z.array(text(1, 120, "Allergen")).max(30),
  variants: z
    .array(
      z.object({
        id: id.optional(),
        name: text(1, 120, "Flavour name"),
        sku: z.string().trim().min(2).max(64).regex(/^[A-Za-z0-9-_]+$/, "SKU: letters, numbers, - and _"),
        priceOverridePaise: paise.nullable(),
        swatchColor: colour,
        isActive: z.boolean(),
        stock: z.coerce.number().int().min(0).max(1_000_000),
        lowStockThreshold: z.coerce.number().int().min(0).max(10_000),
      }),
    )
    .min(1, "Add at least one flavour/variant")
    .max(30),
});
export type ProductInput = z.infer<typeof productInputSchema>;

export const orderUpdateSchema = z.object({
  status: z.enum(["PENDING", "CONFIRMED", "PREPARING", "SHIPPED", "DELIVERED", "CANCELLED"]).optional(),
  paymentStatus: z.enum(["PENDING", "AUTHORIZED", "PAID", "FAILED", "REFUNDED"]).optional(),
});

export const preorderUpdateSchema = z.object({
  status: z.enum(["REGISTERED", "CONTACTED", "CONVERTED", "CANCELLED"]),
});

export const founderUpdateSchema = z.object({
  name: text(2, 80, "Name"),
  roleTitle: text(2, 120, "Role"),
  bio: text(10, 2000, "Bio"),
  funFact: optionalText(255, "Fun fact"),
  favourite: optionalText(120, "Favourite"),
  isVisible: z.boolean(),
  sortOrder: z.coerce.number().int().min(0).max(99),
  // Private fields — only accepted from OWNER role (enforced in the route).
  phone: z
    .union([z.literal(""), phoneSchema])
    .optional()
    .transform((v) => (v === "" ? null : v)),
  privateEmail: z
    .union([z.literal(""), emailSchema])
    .optional()
    .transform((v) => (v === "" ? null : v)),
});

export const settingsUpdateSchema = z.object({
  preordersOpen: z.boolean(),
  ordersEnabled: z.boolean(),
  codEnabled: z.boolean(),
  manualPaymentEnabled: z.boolean(),
  manualPaymentInstructions: optionalText(1000, "Manual payment instructions").transform((v) => v ?? ""),
  shippingFeePaise: paise,
  freeShippingThresholdPaise: paise.nullable(),
  maxQuantityPerItem: z.coerce.number().int().min(1).max(20),
  announcement: optionalText(160, "Announcement").transform((v) => v ?? ""),
  launchDateLabel: optionalText(60, "Launch label").transform((v) => v ?? ""),
  businessEmail: z
    .union([z.literal(""), emailSchema])
    .optional()
    .transform((v) => v ?? ""),
  supportPhone: z
    .union([z.literal(""), phoneSchema])
    .optional()
    .transform((v) => v ?? ""),
  supportHours: optionalText(120, "Support hours").transform((v) => v ?? ""),
  instagramHandle: z
    .string()
    .trim()
    .max(30)
    .regex(/^[A-Za-z0-9._]*$/, "Instagram handle: letters, numbers, . and _")
    .default(""),
});
export type SettingsInput = z.infer<typeof settingsUpdateSchema>;

export const adminCreateSchema = z.object({
  name: nameSchema,
  email: emailSchema,
  role: z.enum(["OWNER", "MANAGER", "STAFF"]),
  password: passwordSchema,
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1).max(200),
  newPassword: passwordSchema,
});

export const reviewModerationSchema = z.object({ status: z.enum(["PENDING", "APPROVED", "REJECTED"]) });
export const messageUpdateSchema = z.object({ status: z.enum(["NEW", "IN_PROGRESS", "RESOLVED", "SPAM"]) });
