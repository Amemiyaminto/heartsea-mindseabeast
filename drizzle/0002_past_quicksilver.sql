CREATE TABLE `record_deletions` (
	`user_id` text NOT NULL,
	`client_id` text NOT NULL,
	`deleted_at` text NOT NULL,
	PRIMARY KEY(`user_id`, `client_id`),
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action
);
