import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const [courseCount, reviewCount, teacherCount, tagCount, typeCount, hotTags, reviewsByType] =
    await Promise.all([
      prisma.course.count(),
      prisma.review.count(),
      prisma.teacher.count(),
      prisma.tag.count(),
      prisma.courseType.count(),
      prisma.tag.findMany({
        where: { count: { gt: 0 } },
        orderBy: { count: "desc" },
        take: 10,
      }),
      prisma.courseType.findMany({
        include: {
          _count: {
            select: { courses: true },
          },
        },
      }),
    ]);

  const reviewsByTypeWithCount = await Promise.all(
    reviewsByType.map(async (type) => {
      const reviews = await prisma.review.count({
        where: {
          course: {
            typeId: type.id,
          },
        },
      });
      return {
        ...type,
        reviewCount: reviews,
      };
    })
  );

  return NextResponse.json({
    courseCount,
    reviewCount,
    teacherCount,
    tagCount,
    typeCount,
    hotTags,
    reviewsByType: reviewsByTypeWithCount,
  });
}
