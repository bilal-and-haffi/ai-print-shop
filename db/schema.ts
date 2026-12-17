import { sql } from "drizzle-orm";

import {
    pgTable,
    serial,
    text,
    varchar,
    integer,
    timestamp,
    doublePrecision,
    uniqueIndex,
} from "drizzle-orm/pg-core";

export const users = pgTable("users", {
    id: serial("id").primaryKey(),
    fullName: text("full_name"),
    phone: varchar("phone", { length: 256 }),
});

export const imageTable = pgTable("image", {
    id: serial("id").primaryKey(),
    prompt: text("prompt").notNull(),
    printifyImageId: text("printify_image_id").notNull(),
    printifyImageUrl: text("printify_image_url").notNull(),
    removedBackgroundPrintifyImageId: text(
        "removed_background_printify_image_id",
    ),
    removedBackgroundPrintifyImageUrl: text(
        "removed_background_printify_image_url",
    ),
    printifyProductId: text("printify_product_id"),
    createdAt: text().default(sql`(CURRENT_TIMESTAMP)`),
});

export const orderTable = pgTable("orders", {
    id: serial("id").primaryKey(),
    printifyOrderId: text("printify_order_id"),
    printifyProductId: text("printify_product_id").notNull(),
    printifyVariantId: text("printify_variant_id").notNull(),
    stripeSessionId: text("stripe_session_id"),
    stripeCustomerId: text("stripe_customer_id"),
    quantity: integer("quantity").notNull(),
    status: text("status").notNull().default("payment_pending"),
    createdAt: text().default(sql`(CURRENT_TIMESTAMP)`),
    emailId: text("email_id"),
});

export const rateLimitsTable = pgTable("rate_limits", {
    bucketKey: text("bucket_key").primaryKey(),
    count: integer("count").notNull().default(0),
    resetAt: timestamp("reset_at", { withTimezone: true }).notNull(),
});

export const printifyProductsTable = pgTable(
    "printify_products",
    {
        id: serial("id").primaryKey(),
        printifyImageId: text("printify_image_id").notNull(),
        blueprintId: integer("blueprint_id").notNull(),
        printProviderId: integer("print_provider_id").notNull(),
        printifyProductId: text("printify_product_id").notNull(),
        position: text("position").notNull().default("front"),
        scale: doublePrecision("scale").notNull().default(0.7),
        x: doublePrecision("x").notNull().default(0.5),
        y: doublePrecision("y").notNull().default(0.5),
        createdAt: timestamp("created_at", { withTimezone: true })
            .notNull()
            .defaultNow(),
        updatedAt: timestamp("updated_at", { withTimezone: true })
            .notNull()
            .defaultNow(),
    },
    (table) => [
        uniqueIndex("printify_products_image_blueprint_provider_idx").on(
            table.printifyImageId,
            table.blueprintId,
            table.printProviderId,
        ),
    ],
);
