-- CreateEnum
CREATE TYPE "EventCategory" AS ENUM ('CONCERT', 'SPORTS', 'THEATER');

-- AlterTable
ALTER TABLE "concerts" ADD COLUMN     "category" "EventCategory" NOT NULL DEFAULT 'CONCERT';

-- AlterTable
ALTER TABLE "users" ALTER COLUMN "role_id" SET DEFAULT '00000000-0000-0000-0000-000000000001';
