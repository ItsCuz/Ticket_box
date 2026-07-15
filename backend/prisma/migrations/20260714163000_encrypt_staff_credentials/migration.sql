-- The application stores only AES-256-GCM ciphertext for retrievable staff
-- credentials. Bcrypt remains the source used to verify staff login.
ALTER TABLE "concert_staff_assignments"
RENAME COLUMN "temporary_password" TO "password_ciphertext";

ALTER TABLE "concert_staff_assignments"
ALTER COLUMN "password_ciphertext" TYPE VARCHAR(512);
