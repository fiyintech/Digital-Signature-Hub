import { pgTable, text, timestamp, uuid, doublePrecision } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const signaturesTable = pgTable("signatures", {
  id: uuid("id").primaryKey().defaultRandom(),
  profileUsername: text("profile_username").notNull(),
  signerName: text("signer_name").notNull(),
  message: text("message"),
  signatureDataUrl: text("signature_data_url").notNull(),
  positionX: doublePrecision("position_x"),
  positionY: doublePrecision("position_y"),
  userId: uuid("user_id"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const insertSignatureSchema = createInsertSchema(signaturesTable).omit({ id: true, createdAt: true });
export type InsertSignature = z.infer<typeof insertSignatureSchema>;
export type Signature = typeof signaturesTable.$inferSelect;
