import { pgTable, text, serial, timestamp, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";

export const signaturesTable = pgTable("signatures", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => usersTable.id, { onDelete: "cascade" }),
  signerName: text("signer_name").notNull(),
  message: text("message"),
  signatureDataUrl: text("signature_data_url").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertSignatureSchema = createInsertSchema(signaturesTable).omit({ id: true, createdAt: true });
export type InsertSignature = z.infer<typeof insertSignatureSchema>;
export type Signature = typeof signaturesTable.$inferSelect;
