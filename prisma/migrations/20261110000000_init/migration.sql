-- CreateEnum
CREATE TYPE "AgeGroup" AS ENUM ('semillitas', 'exploradores', 'creadores', 'transformadores');

-- CreateEnum
CREATE TYPE "ActivityType" AS ENUM ('multiple_choice', 'scenario', 'classification', 'decision', 'challenge', 'observation', 'reflection');

-- CreateEnum
CREATE TYPE "ResourceType" AS ENUM ('video', 'article', 'activity', 'tool', 'book');

-- CreateTable
CREATE TABLE "Category" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "color" TEXT NOT NULL,
    "icon" TEXT NOT NULL,
    "order" INTEGER NOT NULL DEFAULT 0,
    "active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "Category_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Course" (
    "id" SERIAL NOT NULL,
    "categoryId" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "estimatedMinutes" INTEGER NOT NULL DEFAULT 15,
    "order" INTEGER NOT NULL DEFAULT 0,
    "active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "Course_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CourseAdaptation" (
    "id" SERIAL NOT NULL,
    "courseId" INTEGER NOT NULL,
    "ageGroup" "AgeGroup" NOT NULL,
    "content" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "CourseAdaptation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Slide" (
    "id" SERIAL NOT NULL,
    "adaptationId" INTEGER NOT NULL,
    "position" INTEGER NOT NULL,
    "type" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "content" JSONB NOT NULL,

    CONSTRAINT "Slide_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Activity" (
    "id" SERIAL NOT NULL,
    "courseAdaptationId" INTEGER NOT NULL,
    "position" INTEGER NOT NULL DEFAULT 1,
    "type" "ActivityType" NOT NULL,
    "question" TEXT NOT NULL,
    "options" JSONB,
    "correctAnswer" JSONB,
    "feedback" JSONB NOT NULL,

    CONSTRAINT "Activity_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Resource" (
    "id" SERIAL NOT NULL,
    "courseAdaptationId" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "type" "ResourceType" NOT NULL,
    "url" TEXT,
    "verified" BOOLEAN NOT NULL DEFAULT false,
    "active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "Resource_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Fact" (
    "id" SERIAL NOT NULL,
    "text" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "Fact_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Progress" (
    "id" SERIAL NOT NULL,
    "anonymousSessionId" TEXT NOT NULL,
    "courseId" INTEGER NOT NULL,
    "completedSlides" INTEGER[],
    "completed" BOOLEAN NOT NULL DEFAULT false,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Progress_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Category_slug_key" ON "Category"("slug");

-- CreateIndex
CREATE INDEX "Category_active_order_idx" ON "Category"("active", "order");

-- CreateIndex
CREATE UNIQUE INDEX "Course_slug_key" ON "Course"("slug");

-- CreateIndex
CREATE INDEX "Course_categoryId_order_idx" ON "Course"("categoryId", "order");

-- CreateIndex
CREATE UNIQUE INDEX "CourseAdaptation_courseId_ageGroup_key" ON "CourseAdaptation"("courseId", "ageGroup");

-- CreateIndex
CREATE UNIQUE INDEX "Slide_adaptationId_position_key" ON "Slide"("adaptationId", "position");

-- CreateIndex
CREATE INDEX "Activity_courseAdaptationId_idx" ON "Activity"("courseAdaptationId");

-- CreateIndex
CREATE INDEX "Resource_courseAdaptationId_idx" ON "Resource"("courseAdaptationId");

-- CreateIndex
CREATE INDEX "Progress_anonymousSessionId_idx" ON "Progress"("anonymousSessionId");

-- CreateIndex
CREATE UNIQUE INDEX "Progress_anonymousSessionId_courseId_key" ON "Progress"("anonymousSessionId", "courseId");

-- AddForeignKey
ALTER TABLE "Course" ADD CONSTRAINT "Course_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "Category"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CourseAdaptation" ADD CONSTRAINT "CourseAdaptation_courseId_fkey" FOREIGN KEY ("courseId") REFERENCES "Course"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Slide" ADD CONSTRAINT "Slide_adaptationId_fkey" FOREIGN KEY ("adaptationId") REFERENCES "CourseAdaptation"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Activity" ADD CONSTRAINT "Activity_courseAdaptationId_fkey" FOREIGN KEY ("courseAdaptationId") REFERENCES "CourseAdaptation"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Resource" ADD CONSTRAINT "Resource_courseAdaptationId_fkey" FOREIGN KEY ("courseAdaptationId") REFERENCES "CourseAdaptation"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Progress" ADD CONSTRAINT "Progress_courseId_fkey" FOREIGN KEY ("courseId") REFERENCES "Course"("id") ON DELETE CASCADE ON UPDATE CASCADE;
