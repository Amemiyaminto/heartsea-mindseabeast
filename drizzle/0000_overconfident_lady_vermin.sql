CREATE TABLE `answers` (
	`attempt_id` text NOT NULL,
	`ordinal` integer NOT NULL,
	`question_id` text NOT NULL,
	`value` integer NOT NULL,
	PRIMARY KEY(`attempt_id`, `ordinal`),
	FOREIGN KEY (`attempt_id`) REFERENCES `attempts`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `attempts` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`client_id` text NOT NULL,
	`version_id` text NOT NULL,
	`received_at` text NOT NULL,
	`source` text NOT NULL,
	`fingerprint` text NOT NULL,
	`snapshot_json` text NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`version_id`) REFERENCES `test_versions`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `attempt_owner_client` ON `attempts` (`user_id`,`client_id`);--> statement-breakpoint
CREATE INDEX `attempt_owner_time` ON `attempts` (`user_id`,`received_at`,`id`);--> statement-breakpoint
CREATE INDEX `attempt_version_time` ON `attempts` (`version_id`,`received_at`);--> statement-breakpoint
CREATE TABLE `consents` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`notice_version` text NOT NULL,
	`cloud` integer NOT NULL,
	`statistics` integer NOT NULL,
	`recorded_at` text NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `statistics_cache` (
	`key` text PRIMARY KEY NOT NULL,
	`created_at` text NOT NULL,
	`data_json` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `result_templates` (
	`version_id` text PRIMARY KEY NOT NULL,
	`definition_json` text NOT NULL,
	FOREIGN KEY (`version_id`) REFERENCES `test_versions`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `users` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` text NOT NULL,
	`cloud` integer DEFAULT 0 NOT NULL,
	`statistics` integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE `test_versions` (
	`id` text PRIMARY KEY NOT NULL,
	`test_id` text NOT NULL,
	`questionnaire_version` text NOT NULL,
	`definition_json` text NOT NULL,
	`published_at` text NOT NULL
);
