-- AlterTable
ALTER TABLE "User" ADD COLUMN     "certifications" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "companyLocation" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "experience" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "githubUrl" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "graduationYear" INTEGER,
ADD COLUMN     "headline" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "industry" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "linkedinUrl" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "portfolioUrl" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "profileVisibility" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "projects" TEXT NOT NULL DEFAULT '';
