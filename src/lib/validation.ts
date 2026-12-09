import { z } from "zod";

// Bangladesh mobile: 01XXXXXXXXX, optionally with +88 / 88 prefix.
export const phoneRegex = /^(?:\+?88)?01[3-9]\d{8}$/;
export const phoneSchema = z.string().trim().regex(phoneRegex, "Enter a valid Bangladesh mobile number, like 01712345678.");

export const checkoutSchema = z.object({
  fullName: z.string().trim().min(2, "Enter your full name."),
  phone: phoneSchema,
  email: z.string().trim().email("Enter a valid email.").optional().or(z.literal("")),
  divisionId: z.string().min(1, "Choose a division."),
  districtId: z.string().min(1, "Choose a district."),
  upazilaId: z.string().min(1, "Choose an upazila or thana."),
  area: z.string().trim().min(2, "Enter your area or village."),
  fullAddress: z.string().trim().min(5, "Enter your full address."),
  postalCode: z.string().trim().optional(),
  instructions: z.string().trim().optional(),
  saveAddress: z.boolean().optional(),
});
export type CheckoutForm = z.infer<typeof checkoutSchema>;

export const contactSchema = z.object({
  name: z.string().trim().min(2, "Enter your name."),
  email: z.string().trim().email("Enter a valid email."),
  message: z.string().trim().min(10, "Tell us a little more (10+ characters)."),
});
export type ContactForm = z.infer<typeof contactSchema>;
