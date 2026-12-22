CREATE TABLE `problem_report` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`text` text NOT NULL,
	`code` text,
	`app_version` text NOT NULL,
	`created_at` integer NOT NULL,
	`done_at` integer,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `problem_created_idx` ON `problem_report` (`created_at`);--> statement-breakpoint
ALTER TABLE `task_form_version` ADD `rev` integer DEFAULT 0 NOT NULL;