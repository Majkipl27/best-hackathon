CREATE TYPE "public"."age_range" AS ENUM('18-34', '35-64', '65+');--> statement-breakpoint
CREATE TYPE "public"."announcement_source" AS ENUM('interview', 'custom', 'event_companion');--> statement-breakpoint
CREATE TYPE "public"."announcement_status" AS ENUM('open', 'matched', 'done', 'cancelled');--> statement-breakpoint
CREATE TYPE "public"."confirmation_outcome" AS ENUM('ok', 'problem');--> statement-breakpoint
CREATE TYPE "public"."connection_status" AS ENUM('offered', 'accepted', 'declined', 'done', 'problem', 'cancelled');--> statement-breakpoint
CREATE TYPE "public"."help_mode" AS ENUM('in_person', 'phone');--> statement-breakpoint
CREATE TYPE "public"."notification_kind" AS ENUM('suggestion_new', 'connection_offered', 'connection_accepted', 'connection_declined', 'connection_cancelled', 'message_new', 'meeting_reminder', 'confirm_prompt', 'thanks_received', 'thanks_reminder', 'event_reminder', 'event_waitlist_promoted', 'event_invitation', 'support_contact_reminder');--> statement-breakpoint
CREATE TYPE "public"."org_kind" AS ENUM('foundation', 'library', 'senior_club', 'city', 'other');--> statement-breakpoint
CREATE TYPE "public"."org_role" AS ENUM('admin', 'member');--> statement-breakpoint
CREATE TYPE "public"."preset" AS ENUM('mlody', 'standard', 'prosty');--> statement-breakpoint
CREATE TYPE "public"."proposal_status" AS ENUM('new', 'accepted', 'declined');--> statement-breakpoint
CREATE TYPE "public"."signup_role" AS ENUM('participant', 'helper');--> statement-breakpoint
CREATE TYPE "public"."signup_status" AS ENUM('going', 'waitlist', 'cancelled');--> statement-breakpoint
CREATE TYPE "public"."suggest_frequency" AS ENUM('daily', 'few_weekly', 'urgent_only');--> statement-breakpoint
CREATE TYPE "public"."suggestion_action" AS ENUM('accepted', 'dismissed');--> statement-breakpoint
CREATE TYPE "public"."suggestion_kind" AS ENUM('announcement', 'event');--> statement-breakpoint
CREATE TYPE "public"."support_contact_status" AS ENUM('new', 'contacted', 'closed');--> statement-breakpoint
CREATE TYPE "public"."support_topic" AS ENUM('zdrowie', 'kryzys', 'samotnosc', 'przemoc', 'socjalne', 'oszustwo', 'demencja');--> statement-breakpoint
CREATE TYPE "public"."theme" AS ENUM('light', 'dark', 'contrast');--> statement-breakpoint
CREATE TYPE "public"."urgency" AS ENUM('normal', 'soon', 'urgent');--> statement-breakpoint
CREATE TABLE "announcements" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"senior_id" uuid NOT NULL,
	"category_id" integer NOT NULL,
	"title" text NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"when_text" text DEFAULT '' NOT NULL,
	"starts_at" timestamp with time zone,
	"district" text DEFAULT '' NOT NULL,
	"mode" "help_mode"[] DEFAULT '{"in_person"}' NOT NULL,
	"urgency" "urgency" DEFAULT 'normal' NOT NULL,
	"source" "announcement_source" NOT NULL,
	"event_id" uuid,
	"status" "announcement_status" DEFAULT 'open' NOT NULL,
	"embedding" vector(1024),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "blocks" (
	"blocker_id" uuid NOT NULL,
	"blocked_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "blocks_blocker_id_blocked_id_pk" PRIMARY KEY("blocker_id","blocked_id")
);
--> statement-breakpoint
CREATE TABLE "confirmations" (
	"connection_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"outcome" "confirmation_outcome" NOT NULL,
	"note" text,
	"duration_minutes" smallint,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "confirmations_connection_id_user_id_pk" PRIMARY KEY("connection_id","user_id")
);
--> statement-breakpoint
CREATE TABLE "connections" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"announcement_id" uuid NOT NULL,
	"helper_id" uuid NOT NULL,
	"senior_id" uuid NOT NULL,
	"status" "connection_status" DEFAULT 'offered' NOT NULL,
	"scheduled_for" timestamp with time zone,
	"phone_shared" boolean DEFAULT false NOT NULL,
	"intro" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "event_proposals" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"senior_id" uuid NOT NULL,
	"text" text NOT NULL,
	"category" text,
	"can_lead" boolean DEFAULT false NOT NULL,
	"status" "proposal_status" DEFAULT 'new' NOT NULL,
	"org_id" uuid,
	"event_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "event_signups" (
	"event_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"role" "signup_role" DEFAULT 'participant' NOT NULL,
	"status" "signup_status" DEFAULT 'going' NOT NULL,
	"needs_companion" boolean DEFAULT false NOT NULL,
	"companion_announcement_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "event_signups_event_id_user_id_pk" PRIMARY KEY("event_id","user_id")
);
--> statement-breakpoint
CREATE TABLE "events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"org_id" uuid NOT NULL,
	"created_by" uuid,
	"title" text NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"place_name" text NOT NULL,
	"address" text NOT NULL,
	"geo" "point",
	"starts_at" timestamp with time zone NOT NULL,
	"ends_at" timestamp with time zone NOT NULL,
	"capacity" integer,
	"category" text NOT NULL,
	"accessibility" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"is_free" boolean DEFAULT true NOT NULL,
	"seniors_teach" boolean DEFAULT false NOT NULL,
	"volunteers_needed" smallint DEFAULT 0 NOT NULL,
	"from_proposal_id" uuid,
	"embedding" vector(1024),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "help_categories" (
	"id" serial PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"name_pl" text NOT NULL,
	"icon" text NOT NULL,
	CONSTRAINT "help_categories_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "interview_sessions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"status" text DEFAULT 'open' NOT NULL,
	"transcript" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"suggestions" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "messages" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"connection_id" uuid NOT NULL,
	"sender_id" uuid NOT NULL,
	"body" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "notifications" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"kind" "notification_kind" NOT NULL,
	"payload" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"read_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "org_members" (
	"org_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"role" "org_role" DEFAULT 'member' NOT NULL,
	CONSTRAINT "org_members_org_id_user_id_pk" PRIMARY KEY("org_id","user_id")
);
--> statement-breakpoint
CREATE TABLE "organizations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"kind" "org_kind" NOT NULL,
	"city" text DEFAULT 'Gliwice' NOT NULL,
	"support_topics" "support_topic"[] DEFAULT '{}' NOT NULL,
	"contact_person" text,
	"contact_phone" text,
	"response_hours" smallint DEFAULT 24 NOT NULL,
	"working_hours" jsonb,
	"dpa_signed_at" timestamp with time zone,
	"onboarded_by" text,
	"onboarded_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "profiles" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"first_name" text DEFAULT '' NOT NULL,
	"avatar_url" text,
	"district" text DEFAULT '' NOT NULL,
	"city" text DEFAULT 'Gliwice' NOT NULL,
	"geo" "point",
	"is_senior" boolean DEFAULT false NOT NULL,
	"can_help" boolean DEFAULT false NOT NULL,
	"age_range" "age_range",
	"preset" "preset" DEFAULT 'standard' NOT NULL,
	"theme" "theme" DEFAULT 'light' NOT NULL,
	"font_scale" smallint DEFAULT 1 NOT NULL,
	"voice_mode" boolean DEFAULT false NOT NULL,
	"address_form" text,
	"phone_hash" text NOT NULL,
	"phone_enc" text,
	"phone_verified" boolean DEFAULT false NOT NULL,
	"onboarding_done" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "profiles_phoneHash_unique" UNIQUE("phone_hash")
);
--> statement-breakpoint
CREATE TABLE "reports" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"reporter_id" uuid NOT NULL,
	"target_id" uuid NOT NULL,
	"connection_id" uuid,
	"event_id" uuid,
	"reason" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sessions" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "suggestions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"volunteer_id" uuid NOT NULL,
	"kind" "suggestion_kind" NOT NULL,
	"announcement_id" uuid,
	"event_id" uuid,
	"score" double precision NOT NULL,
	"reasons" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"text" text NOT NULL,
	"sent_at" timestamp with time zone DEFAULT now() NOT NULL,
	"seen_at" timestamp with time zone,
	"acted" "suggestion_action"
);
--> statement-breakpoint
CREATE TABLE "support_contacts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"senior_id" uuid NOT NULL,
	"topic" "support_topic" NOT NULL,
	"org_id" uuid NOT NULL,
	"consent_at" timestamp with time zone DEFAULT now() NOT NULL,
	"due_at" timestamp with time zone NOT NULL,
	"reminded_at" timestamp with time zone,
	"escalated_at" timestamp with time zone,
	"status" "support_contact_status" DEFAULT 'new' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "support_resources" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"topic" text NOT NULL,
	"name" text NOT NULL,
	"phone" text NOT NULL,
	"hours_text" text NOT NULL,
	"is247" boolean DEFAULT false NOT NULL,
	"url" text,
	"sort_order" smallint DEFAULT 100 NOT NULL,
	"verified_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "thanks" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"connection_id" uuid NOT NULL,
	"from_id" uuid NOT NULL,
	"to_id" uuid NOT NULL,
	"message" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "thanks_connectionId_unique" UNIQUE("connection_id")
);
--> statement-breakpoint
CREATE TABLE "volunteer_settings" (
	"user_id" uuid PRIMARY KEY NOT NULL,
	"categories" integer[] DEFAULT '{}' NOT NULL,
	"availability" jsonb DEFAULT '{"morning":true,"afternoon":true,"evening":false,"weekend":false}'::jsonb NOT NULL,
	"max_distance_km" real DEFAULT 3 NOT NULL,
	"suggest_frequency" "suggest_frequency" DEFAULT 'daily' NOT NULL,
	"accepts_urgent" boolean DEFAULT false NOT NULL,
	"accepts_phone_help" boolean DEFAULT true NOT NULL
);
--> statement-breakpoint
ALTER TABLE "announcements" ADD CONSTRAINT "announcements_senior_id_profiles_id_fk" FOREIGN KEY ("senior_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "announcements" ADD CONSTRAINT "announcements_category_id_help_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."help_categories"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "announcements" ADD CONSTRAINT "announcements_event_id_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "blocks" ADD CONSTRAINT "blocks_blocker_id_profiles_id_fk" FOREIGN KEY ("blocker_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "blocks" ADD CONSTRAINT "blocks_blocked_id_profiles_id_fk" FOREIGN KEY ("blocked_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "confirmations" ADD CONSTRAINT "confirmations_connection_id_connections_id_fk" FOREIGN KEY ("connection_id") REFERENCES "public"."connections"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "confirmations" ADD CONSTRAINT "confirmations_user_id_profiles_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "connections" ADD CONSTRAINT "connections_announcement_id_announcements_id_fk" FOREIGN KEY ("announcement_id") REFERENCES "public"."announcements"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "connections" ADD CONSTRAINT "connections_helper_id_profiles_id_fk" FOREIGN KEY ("helper_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "connections" ADD CONSTRAINT "connections_senior_id_profiles_id_fk" FOREIGN KEY ("senior_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "event_proposals" ADD CONSTRAINT "event_proposals_senior_id_profiles_id_fk" FOREIGN KEY ("senior_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "event_proposals" ADD CONSTRAINT "event_proposals_org_id_organizations_id_fk" FOREIGN KEY ("org_id") REFERENCES "public"."organizations"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "event_proposals" ADD CONSTRAINT "event_proposals_event_id_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "event_signups" ADD CONSTRAINT "event_signups_event_id_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "event_signups" ADD CONSTRAINT "event_signups_user_id_profiles_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "event_signups" ADD CONSTRAINT "event_signups_companion_announcement_id_announcements_id_fk" FOREIGN KEY ("companion_announcement_id") REFERENCES "public"."announcements"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "events" ADD CONSTRAINT "events_org_id_organizations_id_fk" FOREIGN KEY ("org_id") REFERENCES "public"."organizations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "events" ADD CONSTRAINT "events_created_by_profiles_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."profiles"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "events" ADD CONSTRAINT "events_from_proposal_id_event_proposals_id_fk" FOREIGN KEY ("from_proposal_id") REFERENCES "public"."event_proposals"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "interview_sessions" ADD CONSTRAINT "interview_sessions_user_id_profiles_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "messages" ADD CONSTRAINT "messages_connection_id_connections_id_fk" FOREIGN KEY ("connection_id") REFERENCES "public"."connections"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "messages" ADD CONSTRAINT "messages_sender_id_profiles_id_fk" FOREIGN KEY ("sender_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_user_id_profiles_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "org_members" ADD CONSTRAINT "org_members_org_id_organizations_id_fk" FOREIGN KEY ("org_id") REFERENCES "public"."organizations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "org_members" ADD CONSTRAINT "org_members_user_id_profiles_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reports" ADD CONSTRAINT "reports_reporter_id_profiles_id_fk" FOREIGN KEY ("reporter_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reports" ADD CONSTRAINT "reports_target_id_profiles_id_fk" FOREIGN KEY ("target_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reports" ADD CONSTRAINT "reports_connection_id_connections_id_fk" FOREIGN KEY ("connection_id") REFERENCES "public"."connections"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reports" ADD CONSTRAINT "reports_event_id_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_user_id_profiles_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "suggestions" ADD CONSTRAINT "suggestions_volunteer_id_profiles_id_fk" FOREIGN KEY ("volunteer_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "suggestions" ADD CONSTRAINT "suggestions_announcement_id_announcements_id_fk" FOREIGN KEY ("announcement_id") REFERENCES "public"."announcements"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "suggestions" ADD CONSTRAINT "suggestions_event_id_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "support_contacts" ADD CONSTRAINT "support_contacts_senior_id_profiles_id_fk" FOREIGN KEY ("senior_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "support_contacts" ADD CONSTRAINT "support_contacts_org_id_organizations_id_fk" FOREIGN KEY ("org_id") REFERENCES "public"."organizations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "thanks" ADD CONSTRAINT "thanks_connection_id_connections_id_fk" FOREIGN KEY ("connection_id") REFERENCES "public"."connections"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "thanks" ADD CONSTRAINT "thanks_from_id_profiles_id_fk" FOREIGN KEY ("from_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "thanks" ADD CONSTRAINT "thanks_to_id_profiles_id_fk" FOREIGN KEY ("to_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "volunteer_settings" ADD CONSTRAINT "volunteer_settings_user_id_profiles_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "announcements_status_created_at_index" ON "announcements" USING btree ("status","created_at");--> statement-breakpoint
CREATE INDEX "announcements_senior_id_index" ON "announcements" USING btree ("senior_id");--> statement-breakpoint
CREATE INDEX "announcements_embedding_hnsw" ON "announcements" USING hnsw ("embedding" vector_cosine_ops);--> statement-breakpoint
CREATE INDEX "blocks_blocked_id_index" ON "blocks" USING btree ("blocked_id");--> statement-breakpoint
CREATE UNIQUE INDEX "connections_announcement_id_helper_id_index" ON "connections" USING btree ("announcement_id","helper_id");--> statement-breakpoint
CREATE INDEX "connections_helper_id_index" ON "connections" USING btree ("helper_id");--> statement-breakpoint
CREATE INDEX "connections_senior_id_index" ON "connections" USING btree ("senior_id");--> statement-breakpoint
CREATE INDEX "event_proposals_senior_id_index" ON "event_proposals" USING btree ("senior_id");--> statement-breakpoint
CREATE INDEX "event_signups_user_id_index" ON "event_signups" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "events_starts_at_index" ON "events" USING btree ("starts_at");--> statement-breakpoint
CREATE INDEX "events_org_id_index" ON "events" USING btree ("org_id");--> statement-breakpoint
CREATE INDEX "events_embedding_hnsw" ON "events" USING hnsw ("embedding" vector_cosine_ops);--> statement-breakpoint
CREATE INDEX "interview_sessions_user_id_index" ON "interview_sessions" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "messages_connection_id_created_at_index" ON "messages" USING btree ("connection_id","created_at");--> statement-breakpoint
CREATE INDEX "notifications_user_id_created_at_index" ON "notifications" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE INDEX "org_members_user_id_index" ON "org_members" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "sessions_user_id_index" ON "sessions" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "suggestions_volunteer_id_sent_at_index" ON "suggestions" USING btree ("volunteer_id","sent_at");--> statement-breakpoint
CREATE UNIQUE INDEX "suggestions_volunteer_id_announcement_id_index" ON "suggestions" USING btree ("volunteer_id","announcement_id");--> statement-breakpoint
CREATE UNIQUE INDEX "suggestions_volunteer_id_event_id_index" ON "suggestions" USING btree ("volunteer_id","event_id");--> statement-breakpoint
CREATE INDEX "support_contacts_status_due_at_index" ON "support_contacts" USING btree ("status","due_at");