CREATE TYPE "public"."event_category" AS ENUM('concert', 'conference', 'sports', 'theatre', 'comedy');--> statement-breakpoint
CREATE TABLE "events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"code" text NOT NULL,
	"name" text NOT NULL,
	"venue" text NOT NULL,
	"category" "event_category" NOT NULL,
	"starts_at" timestamp with time zone NOT NULL,
	"price_in_paise" integer NOT NULL,
	"seats_available" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "events_seats_not_negative" CHECK ("events"."seats_available" >= 0),
	CONSTRAINT "events_price_not_negative" CHECK ("events"."price_in_paise" >= 0)
);
--> statement-breakpoint
CREATE UNIQUE INDEX "events_code_unique" ON "events" USING btree ("code");