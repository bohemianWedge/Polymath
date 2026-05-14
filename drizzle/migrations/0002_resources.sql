CREATE TABLE IF NOT EXISTS `resources` (
  `id` TEXT PRIMARY KEY NOT NULL,
  `context_id` TEXT NOT NULL REFERENCES `contexts`(`id`) ON DELETE CASCADE,
  `type` TEXT NOT NULL,
  `label` TEXT NOT NULL,
  `target` TEXT NOT NULL,
  `position` INTEGER NOT NULL DEFAULT 0,
  `created_at` INTEGER NOT NULL DEFAULT (unixepoch())
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `resources_context_idx` ON `resources` (`context_id`);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `resources_position_idx` ON `resources` (`position`);
