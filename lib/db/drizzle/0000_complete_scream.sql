CREATE TABLE IF NOT EXISTS "authscope_audit_events" (
	"id" serial PRIMARY KEY NOT NULL,
	"actor_id" text NOT NULL,
	"action" text NOT NULL,
	"detail" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "authscope_demo_resources" (
	"id" serial PRIMARY KEY NOT NULL,
	"owner_id" text NOT NULL,
	"owner_name" text NOT NULL,
	"name" text NOT NULL,
	"description" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "authscope_findings" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"title" text NOT NULL,
	"category" text NOT NULL,
	"severity" text NOT NULL,
	"endpoint" text NOT NULL,
	"resource_id" integer NOT NULL,
	"evidence" text NOT NULL,
	"business_impact" text NOT NULL,
	"root_cause" text NOT NULL,
	"remediation" text NOT NULL,
	"status" text DEFAULT 'open' NOT NULL,
	"run_id" integer NOT NULL,
	"discovered_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "authscope_lab_config" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" text,
	"mode" text DEFAULT 'secure' NOT NULL,
	"updated_by" text,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "authscope_lab_config_user_id_unique" UNIQUE("user_id")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "authscope_test_results" (
	"id" serial PRIMARY KEY NOT NULL,
	"run_id" integer NOT NULL,
	"case_key" text NOT NULL,
	"name" text NOT NULL,
	"description" text NOT NULL,
	"variant" text DEFAULT 'current' NOT NULL,
	"expected_outcome" text NOT NULL,
	"expected_status" integer NOT NULL,
	"actual_outcome" text NOT NULL,
	"actual_status" integer NOT NULL,
	"passed" boolean NOT NULL,
	"severity" text,
	"evidence" text NOT NULL,
	"remediation" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "authscope_test_runs" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"mode" text NOT NULL,
	"total" integer DEFAULT 0 NOT NULL,
	"passed" integer DEFAULT 0 NOT NULL,
	"failed" integer DEFAULT 0 NOT NULL,
	"findings" integer DEFAULT 0 NOT NULL,
	"duration_ms" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
DO $$
BEGIN
	IF NOT EXISTS (
		SELECT 1 FROM pg_constraint
		WHERE conname = 'authscope_findings_run_id_authscope_test_runs_id_fk'
			AND conrelid = 'public.authscope_findings'::regclass
	) THEN
		ALTER TABLE "authscope_findings"
			ADD CONSTRAINT "authscope_findings_run_id_authscope_test_runs_id_fk"
			FOREIGN KEY ("run_id") REFERENCES "public"."authscope_test_runs"("id")
			ON DELETE cascade ON UPDATE no action;
	END IF;
END $$;
--> statement-breakpoint
DO $$
BEGIN
	IF NOT EXISTS (
		SELECT 1 FROM pg_constraint
		WHERE conname = 'authscope_test_results_run_id_authscope_test_runs_id_fk'
			AND conrelid = 'public.authscope_test_results'::regclass
	) THEN
		ALTER TABLE "authscope_test_results"
			ADD CONSTRAINT "authscope_test_results_run_id_authscope_test_runs_id_fk"
			FOREIGN KEY ("run_id") REFERENCES "public"."authscope_test_runs"("id")
			ON DELETE cascade ON UPDATE no action;
	END IF;
END $$;
