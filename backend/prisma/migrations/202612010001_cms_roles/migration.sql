ALTER TYPE "Role" ADD VALUE 'GLOBAL_EDITOR';
ALTER TYPE "Role" ADD VALUE 'REVIEWER';

ALTER TABLE "ActivityRevision" ADD COLUMN "submittedById" TEXT;
ALTER TABLE "EesaOverviewRevision" ADD COLUMN "submittedById" TEXT;
ALTER TABLE "DepartmentRevision" ADD COLUMN "submittedById" TEXT;
ALTER TABLE "TeamRevision" ADD COLUMN "submittedById" TEXT;
ALTER TABLE "SiteContentRevision" ADD COLUMN "submittedById" TEXT;
