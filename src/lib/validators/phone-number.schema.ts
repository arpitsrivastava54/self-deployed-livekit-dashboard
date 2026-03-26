import { z } from "zod";

export const createPhoneNumberSchema = z.object({
  number: z.string().min(1, "Phone number is required").max(64),
  username: z.string().min(1, "Username is required").max(256),
  password: z.string().min(1, "Password is required").max(512),
});

export const updatePhoneNumberSchema = z
  .object({
    number: z.string().min(1).max(64).optional(),
    username: z.string().min(1).max(256).optional(),
    password: z.string().min(1).max(512).optional(),
  })
  .refine((d) => d.number !== undefined || d.username !== undefined || d.password !== undefined, {
    message: "Provide at least one field to update",
  });
