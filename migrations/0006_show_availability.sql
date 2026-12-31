CREATE TABLE "show_availability" (
	"listingDate" date NOT NULL,
	"showId" integer NOT NULL,
	"startsAt" integer NOT NULL,
	"observedAt" integer NOT NULL,
	"label" text NOT NULL,
	"capacity" integer,
	"remaining" integer,
	CONSTRAINT "show_availability_listingDate_showId_observedAt_pk" PRIMARY KEY("listingDate","showId","observedAt")
);
--> statement-breakpoint
ALTER TABLE "show_availability" ENABLE ROW LEVEL SECURITY;
