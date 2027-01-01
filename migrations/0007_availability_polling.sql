CREATE TABLE "availability_polling" (
	"id" integer PRIMARY KEY NOT NULL,
	"enabled" boolean DEFAULT true NOT NULL,
	"last_slot" integer DEFAULT -1 NOT NULL,
	"failures" integer DEFAULT 0 NOT NULL,
	"retry_at" timestamp with time zone
);
--> statement-breakpoint
ALTER TABLE "availability_polling" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
INSERT INTO "availability_polling" ("id") VALUES (1);
