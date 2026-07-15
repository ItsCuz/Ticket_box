-- Store the number of check-in staff requested by the organizer.
ALTER TABLE "concerts"
ADD COLUMN "required_staff_count" INTEGER NOT NULL DEFAULT 1;

-- Assign existing STAFF accounts to an approved concert.
CREATE TABLE "concert_staff_assignments" (
    "id" UUID NOT NULL,
    "concert_id" UUID NOT NULL,
    "staff_id" UUID NOT NULL,
    "assigned_by" UUID NOT NULL,
    "assigned_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "concert_staff_assignments_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "concert_staff_assignments_concert_id_staff_id_key"
ON "concert_staff_assignments"("concert_id", "staff_id");

CREATE INDEX "concert_staff_assignments_staff_id_idx"
ON "concert_staff_assignments"("staff_id");

CREATE INDEX "concert_staff_assignments_assigned_by_idx"
ON "concert_staff_assignments"("assigned_by");

ALTER TABLE "concert_staff_assignments"
ADD CONSTRAINT "concert_staff_assignments_concert_id_fkey"
FOREIGN KEY ("concert_id") REFERENCES "concerts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "concert_staff_assignments"
ADD CONSTRAINT "concert_staff_assignments_staff_id_fkey"
FOREIGN KEY ("staff_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "concert_staff_assignments"
ADD CONSTRAINT "concert_staff_assignments_assigned_by_fkey"
FOREIGN KEY ("assigned_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
