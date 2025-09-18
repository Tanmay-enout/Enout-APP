/*
  Warnings:

  - You are about to drop the column `category` on the `rooms` table. All the data in the column will be lost.
  - You are about to drop the column `maxGuests` on the `rooms` table. All the data in the column will be lost.
  - Added the required column `updatedAt` to the `room_assignments` table without a default value. This is not possible if the table is not empty.
  - Added the required column `capacity` to the `rooms` table without a default value. This is not possible if the table is not empty.
  - Added the required column `eventId` to the `rooms` table without a default value. This is not possible if the table is not empty.
  - Added the required column `updatedAt` to the `rooms` table without a default value. This is not possible if the table is not empty.

*/
-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_room_assignments" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "roomId" TEXT NOT NULL,
    "attendeeId" TEXT NOT NULL,
    "assignedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "room_assignments_roomId_fkey" FOREIGN KEY ("roomId") REFERENCES "rooms" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "room_assignments_attendeeId_fkey" FOREIGN KEY ("attendeeId") REFERENCES "event_attendees" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_room_assignments" ("attendeeId", "assignedAt", "createdAt", "updatedAt", "id", "roomId") SELECT "attendeeId", "createdAt", "createdAt", "createdAt", "id", "roomId" FROM "room_assignments";
DROP TABLE "room_assignments";
ALTER TABLE "new_room_assignments" RENAME TO "room_assignments";
CREATE UNIQUE INDEX "room_assignments_roomId_attendeeId_key" ON "room_assignments"("roomId", "attendeeId");
CREATE TABLE "new_rooms" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "eventId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "capacity" INTEGER NOT NULL,
    "building" TEXT,
    "floor" TEXT,
    "notes" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "rooms_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "events" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_rooms" ("id", "eventId", "name", "capacity", "createdAt", "updatedAt") 
SELECT "id", (SELECT id FROM events LIMIT 1), "name", COALESCE("maxGuests", 2), "createdAt", "createdAt" FROM "rooms";
DROP TABLE "rooms";
ALTER TABLE "new_rooms" RENAME TO "rooms";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
