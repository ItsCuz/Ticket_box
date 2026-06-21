-- CreateEnum
CREATE TYPE "TicketZoneType" AS ENUM ('SEATING', 'STANDING');

-- AlterTable
ALTER TABLE "ticket_types" ADD COLUMN     "color_code" TEXT,
ADD COLUMN     "detailed_map_url" TEXT,
ADD COLUMN     "svg_ref" TEXT,
ADD COLUMN     "type" "TicketZoneType" NOT NULL DEFAULT 'SEATING';

-- AlterTable
ALTER TABLE "users" ALTER COLUMN "role_id" SET DEFAULT '00000000-0000-0000-0000-000000000001';
