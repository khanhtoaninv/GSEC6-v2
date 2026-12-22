ALTER TABLE `session` ADD `mfa_ok` integer DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE `user` ADD `totp_pending` text;--> statement-breakpoint
ALTER TABLE `user` ADD `totp_last_step` integer;--> statement-breakpoint
ALTER TABLE `attempt` ADD `state` text;