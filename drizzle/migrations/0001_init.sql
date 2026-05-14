CREATE TABLE IF NOT EXISTS `contexts` (
  `id` TEXT PRIMARY KEY NOT NULL,
  `name` TEXT NOT NULL,
  `color` TEXT NOT NULL DEFAULT '#71717A',
  `image_path` TEXT,
  `position` INTEGER NOT NULL DEFAULT 0,
  `is_archived` INTEGER NOT NULL DEFAULT 0,
  `is_inbox` INTEGER NOT NULL DEFAULT 0,
  `created_at` INTEGER NOT NULL DEFAULT (unixepoch())
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `contexts_position_idx` ON `contexts` (`position`);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS `contexts_inbox_unique`
  ON `contexts` (`is_inbox`) WHERE `is_inbox` = 1;
--> statement-breakpoint

CREATE TABLE IF NOT EXISTS `goals` (
  `id` TEXT PRIMARY KEY NOT NULL,
  `context_id` TEXT NOT NULL REFERENCES `contexts`(`id`) ON DELETE RESTRICT,
  `title` TEXT NOT NULL,
  `description` TEXT,
  `type` TEXT NOT NULL DEFAULT 'binary',
  `target_value` INTEGER,
  `current_value` INTEGER NOT NULL DEFAULT 0,
  `deadline` INTEGER,
  `status` TEXT NOT NULL DEFAULT 'active',
  `achieved_at` INTEGER,
  `created_at` INTEGER NOT NULL DEFAULT (unixepoch())
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `goals_context_idx` ON `goals` (`context_id`);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `goals_status_idx` ON `goals` (`status`);
--> statement-breakpoint

CREATE TABLE IF NOT EXISTS `tasks` (
  `id` TEXT PRIMARY KEY NOT NULL,
  `context_id` TEXT NOT NULL REFERENCES `contexts`(`id`) ON DELETE RESTRICT,
  `goal_id` TEXT REFERENCES `goals`(`id`) ON DELETE SET NULL,
  `title` TEXT NOT NULL,
  `notes` TEXT,
  `status` TEXT NOT NULL DEFAULT 'todo',
  `position` INTEGER NOT NULL DEFAULT 0,
  `due_date` INTEGER,
  `created_at` INTEGER NOT NULL DEFAULT (unixepoch()),
  `completed_at` INTEGER
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `tasks_context_idx` ON `tasks` (`context_id`);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `tasks_goal_idx` ON `tasks` (`goal_id`);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `tasks_status_idx` ON `tasks` (`status`);
--> statement-breakpoint

CREATE TABLE IF NOT EXISTS `retro_notes` (
  `week_id` TEXT PRIMARY KEY NOT NULL,
  `body` TEXT NOT NULL DEFAULT '',
  `updated_at` INTEGER NOT NULL DEFAULT (unixepoch())
);
