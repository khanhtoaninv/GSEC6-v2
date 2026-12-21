CREATE TABLE `enrollment` (
	`id` text PRIMARY KEY NOT NULL,
	`class_id` text NOT NULL,
	`student_id` text NOT NULL,
	`joined_at` integer NOT NULL,
	`left_at` integer,
	FOREIGN KEY (`class_id`) REFERENCES `class`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`student_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `enrollment_uq` ON `enrollment` (`class_id`,`student_id`);--> statement-breakpoint
CREATE TABLE `invite` (
	`id` text PRIMARY KEY NOT NULL,
	`class_id` text NOT NULL,
	`student_id` text,
	`status` text NOT NULL,
	`created_at` integer NOT NULL,
	`responded_at` integer,
	FOREIGN KEY (`class_id`) REFERENCES `class`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`student_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `invite_class_idx` ON `invite` (`class_id`);--> statement-breakpoint
CREATE INDEX `invite_student_idx` ON `invite` (`student_id`);--> statement-breakpoint
CREATE TABLE `class` (
	`id` text PRIMARY KEY NOT NULL,
	`teacher_id` text NOT NULL,
	`name` text NOT NULL,
	`grade` integer NOT NULL,
	`join_code` text NOT NULL,
	`created_at` integer NOT NULL,
	`archived_at` integer,
	FOREIGN KEY (`teacher_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `class_join_code_uq` ON `class` (`join_code`);--> statement-breakpoint
CREATE INDEX `class_teacher_idx` ON `class` (`teacher_id`);--> statement-breakpoint
CREATE TABLE `session` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`token_hash` text NOT NULL,
	`created_at` integer NOT NULL,
	`last_seen_at` integer NOT NULL,
	`expires_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `session_token_uq` ON `session` (`token_hash`);--> statement-breakpoint
CREATE INDEX `session_user_idx` ON `session` (`user_id`);--> statement-breakpoint
CREATE TABLE `student_profile` (
	`user_id` text PRIMARY KEY NOT NULL,
	`full_name` text NOT NULL,
	`parent_phone` text,
	`zalo_consent` integer DEFAULT false NOT NULL,
	`zalo_consent_at` integer,
	`recording_consent` integer DEFAULT false NOT NULL,
	`recording_consent_at` integer,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `user` (
	`id` text PRIMARY KEY NOT NULL,
	`role` text NOT NULL,
	`username` text NOT NULL,
	`email` text,
	`password_hash` text NOT NULL,
	`must_change_password` integer DEFAULT true NOT NULL,
	`totp_secret` text,
	`status` text DEFAULT 'active' NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `user_username_uq` ON `user` (`username`);--> statement-breakpoint
CREATE UNIQUE INDEX `user_email_uq` ON `user` (`email`);--> statement-breakpoint
CREATE TABLE `audio_asset` (
	`id` text PRIMARY KEY NOT NULL,
	`task_version_id` text NOT NULL,
	`r2_key` text NOT NULL,
	`segments` text NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`task_version_id`) REFERENCES `task_version`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `audio_asset_version_idx` ON `audio_asset` (`task_version_id`);--> statement-breakpoint
CREATE TABLE `lesson_title` (
	`grade` integer NOT NULL,
	`unit_no` integer NOT NULL,
	`lesson` integer NOT NULL,
	`title` text NOT NULL,
	PRIMARY KEY(`grade`, `unit_no`, `lesson`)
);
--> statement-breakpoint
CREATE TABLE `settings` (
	`key` text PRIMARY KEY NOT NULL,
	`value` text NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `task` (
	`id` text PRIMARY KEY NOT NULL,
	`code` text NOT NULL,
	`grade` integer NOT NULL,
	`unit_no` integer NOT NULL,
	`lesson` integer NOT NULL,
	`task_no` integer NOT NULL,
	`title` text NOT NULL,
	`form_id` text NOT NULL,
	`optional` integer DEFAULT false NOT NULL,
	`status` text NOT NULL,
	`archived_at` integer,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `task_code_uq` ON `task` (`code`);--> statement-breakpoint
CREATE INDEX `task_place_idx` ON `task` (`grade`,`unit_no`,`lesson`,`task_no`);--> statement-breakpoint
CREATE TABLE `task_form_version` (
	`id` text PRIMARY KEY NOT NULL,
	`form_id` text NOT NULL,
	`version` integer NOT NULL,
	`texts` text NOT NULL,
	`params` text NOT NULL,
	`status` text NOT NULL,
	`published_at` integer,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `task_form_version_uq` ON `task_form_version` (`form_id`,`version`);--> statement-breakpoint
CREATE TABLE `task_version` (
	`id` text PRIMARY KEY NOT NULL,
	`task_id` text NOT NULL,
	`version` integer NOT NULL,
	`content` text NOT NULL,
	`provisional` integer NOT NULL,
	`published_at` integer,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`task_id`) REFERENCES `task`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `task_version_uq` ON `task_version` (`task_id`,`version`);--> statement-breakpoint
CREATE TABLE `unit` (
	`id` text PRIMARY KEY NOT NULL,
	`grade` integer NOT NULL,
	`unit_no` integer NOT NULL,
	`name` text,
	`ai_notes` text
);
--> statement-breakpoint
CREATE UNIQUE INDEX `unit_uq` ON `unit` (`grade`,`unit_no`);--> statement-breakpoint
CREATE TABLE `attempt` (
	`id` text PRIMARY KEY NOT NULL,
	`student_id` text NOT NULL,
	`task_version_id` text NOT NULL,
	`form_version_id` text NOT NULL,
	`status` text NOT NULL,
	`result` text,
	`started_at` integer NOT NULL,
	`finished_at` integer,
	FOREIGN KEY (`student_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`task_version_id`) REFERENCES `task_version`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`form_version_id`) REFERENCES `task_form_version`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `attempt_student_idx` ON `attempt` (`student_id`,`started_at`);--> statement-breakpoint
CREATE TABLE `attempt_unit` (
	`id` text PRIMARY KEY NOT NULL,
	`attempt_id` text NOT NULL,
	`unit_index` integer NOT NULL,
	`answers` text NOT NULL,
	`tries` integer NOT NULL,
	`label` text,
	`hints_used` integer DEFAULT 0 NOT NULL,
	`input_mode` text,
	FOREIGN KEY (`attempt_id`) REFERENCES `attempt`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `attempt_unit_uq` ON `attempt_unit` (`attempt_id`,`unit_index`);--> statement-breakpoint
CREATE TABLE `recording` (
	`id` text PRIMARY KEY NOT NULL,
	`attempt_unit_id` text NOT NULL,
	`r2_key` text NOT NULL,
	`duration_ms` integer NOT NULL,
	`expires_at` integer NOT NULL,
	FOREIGN KEY (`attempt_unit_id`) REFERENCES `attempt_unit`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `report` (
	`id` text PRIMARY KEY NOT NULL,
	`student_id` text NOT NULL,
	`kind` text NOT NULL,
	`grade` integer NOT NULL,
	`unit_no` integer NOT NULL,
	`lesson` integer,
	`data` text NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`student_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `report_student_idx` ON `report` (`student_id`,`created_at`);--> statement-breakpoint
CREATE TABLE `stored_content` (
	`id` text PRIMARY KEY NOT NULL,
	`student_id` text NOT NULL,
	`source_task_id` text NOT NULL,
	`content` text NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`student_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`source_task_id`) REFERENCES `task`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `stored_content_uq` ON `stored_content` (`student_id`,`source_task_id`);--> statement-breakpoint
CREATE TABLE `transcript` (
	`id` text PRIMARY KEY NOT NULL,
	`attempt_unit_id` text NOT NULL,
	`text` text NOT NULL,
	`confirmed_at` integer NOT NULL,
	FOREIGN KEY (`attempt_unit_id`) REFERENCES `attempt_unit`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `ai_log` (
	`id` text PRIMARY KEY NOT NULL,
	`role` text NOT NULL,
	`anon_id` text NOT NULL,
	`prompt_version` text NOT NULL,
	`output` text,
	`latency_ms` integer,
	`cost_micros` integer,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `ai_log_created_idx` ON `ai_log` (`created_at`);--> statement-breakpoint
CREATE TABLE `audit_log` (
	`id` text PRIMARY KEY NOT NULL,
	`actor_id` text,
	`action` text NOT NULL,
	`target_type` text NOT NULL,
	`target_id` text NOT NULL,
	`detail` text,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `audit_target_idx` ON `audit_log` (`target_type`,`target_id`);--> statement-breakpoint
CREATE INDEX `audit_created_idx` ON `audit_log` (`created_at`);--> statement-breakpoint
CREATE TABLE `notification` (
	`id` text PRIMARY KEY NOT NULL,
	`student_id` text NOT NULL,
	`kind` text NOT NULL,
	`status` text NOT NULL,
	`payload` text NOT NULL,
	`created_at` integer NOT NULL,
	`sent_at` integer,
	FOREIGN KEY (`student_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `notification_status_idx` ON `notification` (`status`,`created_at`);