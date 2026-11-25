import { z } from "zod";

export const shopCategories = [
  "Fashion and Clothing",
  "Textile and Fabrics",
  "Jewellery and Accessories",
  "Beauty and Personal Care",
  "Food and Beverages",
  "Home and Living",
  "Handmade Products",
  "Footwear",
  "Electronics and Gadgets",
  "Lifestyle Products",
  "Other",
] as const;

export const employeeRoles = ["Sales Staff", "Shop Assistant", "Tailor", "Designer", "Production Worker", "Cashier", "Supervisor", "Other"] as const;

const phone = /^(?:\+91[\s-]?)?[6-9]\d{9}$/;
const url = z.string().trim().url("Enter a valid web address.");

export const shopSchema = z.object({
  name: z.string().trim().min(2, "Enter your shop name.").max(120),
  category: z.enum(shopCategories),
  customCategory: z.string().trim().max(80),
  description: z.string().trim().min(20, "Add at least 20 characters about your shop.").max(1200),
  location: z.string().trim().min(2, "Enter a location.").max(120),
  address: z.string().trim().min(8, "Enter the full shop address.").max(300),
  pincode: z.string().trim().regex(/^\d{6}$/, "Enter a six-digit pincode."),
  district: z.string().trim().min(2, "Enter your district.").max(100),
  state: z.string().trim().min(2, "Enter your state.").max(100),
  email: z.string().trim().email("Enter a valid shop email.").max(255),
  phone: z.string().trim().regex(phone, "Enter a valid Indian phone number."),
  alternativePhone: z.string().trim().refine((value) => !value || phone.test(value), "Enter a valid Indian phone number."),
  instagram: z.string().trim().refine((value) => !value || url.safeParse(value.startsWith("@") ? `https://instagram.com/${value.slice(1)}` : value).success, "Enter an Instagram username or valid URL."),
  social: z.string().trim().refine((value) => !value || url.safeParse(value).success, "Enter a valid web address."),
});

export const ownerSchema = z.object({
  fullName: z.string().trim().min(2, "Enter the owner's name.").max(120),
  email: z.string().trim().email("Enter a valid owner email.").max(255),
  phone: z.string().trim().regex(phone, "Enter a valid Indian phone number."),
  designation: z.string().trim().min(2, "Select a designation.").max(80),
});

export const employeeSchema = z.object({
  name: z.string().trim().min(2, "Enter the employee name.").max(120),
  phone: z.string().trim().refine((value) => !value || phone.test(value), "Enter a valid Indian phone number."),
  email: z.string().trim().refine((value) => !value || z.string().email().safeParse(value).success, "Enter a valid email address."),
  designation: z.string().trim().min(2, "Enter the employee role.").max(80),
});

export type ShopForm = z.infer<typeof shopSchema>;
export type OwnerForm = z.infer<typeof ownerSchema>;
export type EmployeeForm = z.infer<typeof employeeSchema>;
