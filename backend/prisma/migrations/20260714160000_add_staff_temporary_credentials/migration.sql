-- Persist the generated temporary password so Admin and Organizer can hand
-- the event-specific login credentials to their physical check-in staff.
ALTER TABLE "concert_staff_assignments"
ADD COLUMN "temporary_password" VARCHAR(255);
