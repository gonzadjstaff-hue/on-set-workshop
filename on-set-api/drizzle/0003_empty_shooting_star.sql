ALTER TABLE "registrations" ADD COLUMN "mp_payment_id" text;--> statement-breakpoint
ALTER TABLE "registrations" ADD CONSTRAINT "registrations_mpPaymentId_unique" UNIQUE("mp_payment_id");