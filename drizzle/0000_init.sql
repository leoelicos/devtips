CREATE TABLE "diagnostics" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"form" text NOT NULL,
	"errors" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "feedback" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"kind" text NOT NULL,
	"message" text NOT NULL,
	"email" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "feedback_message_len" CHECK (char_length("feedback"."message") between 10 and 1000)
);
--> statement-breakpoint
CREATE TABLE "tips" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"username" text NOT NULL,
	"topic" text NOT NULL,
	"body" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "tips_username_len" CHECK (char_length("tips"."username") between 1 and 40),
	CONSTRAINT "tips_body_len" CHECK (char_length("tips"."body") between 15 and 400)
);
--> statement-breakpoint
CREATE INDEX "diagnostics_created_idx" ON "diagnostics" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "tips_created_idx" ON "tips" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "tips_topic_idx" ON "tips" USING btree ("topic");