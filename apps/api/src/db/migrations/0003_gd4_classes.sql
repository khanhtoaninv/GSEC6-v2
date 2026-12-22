ALTER TABLE `invite` ADD `username` text;--> statement-breakpoint
ALTER TABLE `user` ADD `display_name` text;--> statement-breakpoint
CREATE INDEX `enrollment_student_idx` ON `enrollment` (`student_id`,`joined_at`);