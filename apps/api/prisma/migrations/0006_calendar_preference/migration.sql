CREATE TYPE "CalendarPreference" AS ENUM ('PERSIAN', 'GREGORIAN');
ALTER TABLE "User"
ADD COLUMN "calendarPreference" "CalendarPreference" NOT NULL DEFAULT 'PERSIAN';
