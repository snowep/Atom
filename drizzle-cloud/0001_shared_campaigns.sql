CREATE TABLE "campaigns" (
  "id" text PRIMARY KEY NOT NULL,
  "owner_id" text NOT NULL,
  "name" text NOT NULL,
  "scene" text NOT NULL,
  "state_version" integer DEFAULT 1 NOT NULL,
  "state" jsonb NOT NULL,
  "current_turn_user_id" text,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "campaigns_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "users"("id") ON DELETE CASCADE,
  CONSTRAINT "campaigns_current_turn_user_id_users_id_fk" FOREIGN KEY ("current_turn_user_id") REFERENCES "users"("id") ON DELETE SET NULL
);
--> statement-breakpoint
CREATE INDEX "campaigns_owner_updated_idx" ON "campaigns" USING btree ("owner_id", "updated_at");
--> statement-breakpoint
CREATE TABLE "campaign_members" (
  "campaign_id" text NOT NULL,
  "user_id" text NOT NULL,
  "character_id" text NOT NULL,
  "role" text DEFAULT 'player' NOT NULL,
  "turn_order" integer DEFAULT 0 NOT NULL,
  "last_seen_at" timestamp with time zone DEFAULT now() NOT NULL,
  "joined_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "campaign_members_campaign_id_user_id_pk" PRIMARY KEY("campaign_id", "user_id"),
  CONSTRAINT "campaign_members_campaign_id_campaigns_id_fk" FOREIGN KEY ("campaign_id") REFERENCES "campaigns"("id") ON DELETE CASCADE,
  CONSTRAINT "campaign_members_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE,
  CONSTRAINT "campaign_members_character_id_cloud_characters_id_fk" FOREIGN KEY ("character_id") REFERENCES "cloud_characters"("id") ON DELETE CASCADE
);
--> statement-breakpoint
CREATE INDEX "campaign_members_character_idx" ON "campaign_members" USING btree ("character_id");
--> statement-breakpoint
CREATE TABLE "campaign_invites" (
  "code" text PRIMARY KEY NOT NULL,
  "campaign_id" text NOT NULL,
  "created_by" text NOT NULL,
  "role" text DEFAULT 'player' NOT NULL,
  "expires_at" timestamp with time zone NOT NULL,
  "uses_remaining" integer DEFAULT 4 NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "campaign_invites_campaign_id_campaigns_id_fk" FOREIGN KEY ("campaign_id") REFERENCES "campaigns"("id") ON DELETE CASCADE,
  CONSTRAINT "campaign_invites_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE CASCADE
);
--> statement-breakpoint
CREATE INDEX "campaign_invites_campaign_idx" ON "campaign_invites" USING btree ("campaign_id");
--> statement-breakpoint
CREATE TABLE "campaign_actions" (
  "id" text PRIMARY KEY NOT NULL,
  "campaign_id" text NOT NULL,
  "actor_user_id" text NOT NULL,
  "base_version" integer NOT NULL,
  "result_version" integer NOT NULL,
  "action" jsonb NOT NULL,
  "message" text NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "campaign_actions_campaign_id_campaigns_id_fk" FOREIGN KEY ("campaign_id") REFERENCES "campaigns"("id") ON DELETE CASCADE,
  CONSTRAINT "campaign_actions_actor_user_id_users_id_fk" FOREIGN KEY ("actor_user_id") REFERENCES "users"("id") ON DELETE CASCADE
);
--> statement-breakpoint
CREATE INDEX "campaign_actions_campaign_created_idx" ON "campaign_actions" USING btree ("campaign_id", "created_at");
