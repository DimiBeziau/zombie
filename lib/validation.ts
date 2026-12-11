import { z } from "zod";

export const usernameSchema = z
  .string()
  .trim()
  .min(3, "Pseudo : 3 caractères minimum")
  .max(20, "Pseudo : 20 caractères maximum")
  .regex(/^[A-Za-z0-9_.-]+$/, "Pseudo : lettres, chiffres, _ . - uniquement");

export const loginSchema = z.object({
  username: z.string().trim().min(1).max(40),
  password: z.string().min(1).max(200),
});

export const registerSchema = z.object({
  username: usernameSchema,
  password: z.string().min(8, "Mot de passe : 8 caractères minimum").max(200),
});

const optInt = (max: number) =>
  z.preprocess(
    (v) => (v === "" || v === null || v === undefined ? undefined : Number(v)),
    z.number().int().min(0).max(max).optional(),
  );

export const playerInputSchema = z.object({
  userId: z.number().int().positive().optional(),
  guestName: z.string().trim().min(1).max(30).optional(),
  deaths: optInt(9999),
});

export const matchSchema = z.object({
  mapId: z.coerce.number().int().positive("Choisis une map"),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date invalide"),
  round: z.coerce.number().int().min(1, "Manche : 1 minimum").max(999, "Manche : 999 maximum"),
  type: z.enum(["public", "private"]),
  playerCount: optInt(12).transform((v) => (v ? v : undefined)),
  notes: z.string().trim().max(1000).optional(),
  myDeaths: optInt(9999),
  teammates: z.array(playerInputSchema).max(11).default([]),
});
export type MatchInput = z.infer<typeof matchSchema>;

export const customMapSchema = z.object({
  gameId: z.coerce.number().int().positive(),
  name: z.string().trim().min(2, "Nom : 2 caractères minimum").max(40),
});
