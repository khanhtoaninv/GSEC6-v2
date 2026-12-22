DROP TABLE `recording`;--> statement-breakpoint
CREATE TABLE `recording` (
	`id` text PRIMARY KEY NOT NULL,
	`attempt_id` text NOT NULL,
	`unit_index` integer NOT NULL,
	`r2_key` text NOT NULL,
	`duration_ms` integer NOT NULL,
	`created_at` integer NOT NULL,
	`expires_at` integer NOT NULL,
	FOREIGN KEY (`attempt_id`) REFERENCES `attempt`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `recording_uq` ON `recording` (`attempt_id`,`unit_index`);--> statement-breakpoint
CREATE INDEX `recording_expires_idx` ON `recording` (`expires_at`);--> statement-breakpoint
DROP INDEX `notification_status_idx`;--> statement-breakpoint
ALTER TABLE `notification` ADD `dedupe_key` text;--> statement-breakpoint
ALTER TABLE `notification` ADD `attempts` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `notification` ADD `next_at` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `notification` ADD `error` text;--> statement-breakpoint
ALTER TABLE `notification` ADD `source` text;--> statement-breakpoint
CREATE UNIQUE INDEX `notification_dedupe_uq` ON `notification` (`dedupe_key`);--> statement-breakpoint
CREATE INDEX `notification_status_idx` ON `notification` (`status`,`next_at`);