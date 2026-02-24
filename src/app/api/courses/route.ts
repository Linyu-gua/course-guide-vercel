import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const typeId = searchParams.get("typeId");
  const search = searchParams.get("search");
  const tagId = searchParams.get("tagId");
  const teacherId = searchParams.get("teacherId");
  const sortBy = searchParams.get("sortBy") || "recent";

  const where: any = {};

  if (typeId) {
    const subTypes = await prisma.courseType.findMany({
      where: { parentId: typeId },
      select: { id: true },
    });
    const typeIds = [typeId, ...subTypes.map((t) => t.id)];
    where.typeId = { in: typeIds };
  }

  if (tagId) {
    where.reviews = {
      some: {
        tags: {
          some: {
            tagId: tagId,
          },
        },
      },
    };
  }

  if (teacherId) {
    where.reviews = {
      some: {
        teacherId: teacherId,
      },
    };
  }

  if (search) {
    const matchingTypes = await prisma.courseType.findMany({
      where: { name: { contains: search } },
      select: { id: true },
    });
    const matchingTags = await prisma.tag.findMany({
      where: { name: { contains: search } },
      select: { id: true },
    });
    const matchingTeachers = await prisma.teacher.findMany({
      where: { name: { contains: search } },
      select: { id: true },
    });

    const coursesWithTag = matchingTags.length > 0 ? await prisma.course.findMany({
      where: {
        reviews: {
          some: {
            tags: { some: { tagId: { in: matchingTags.map(t => t.id) } } },
          },
        },
      },
      select: { id: true },
    }) : [];

    const coursesWithTeacher = matchingTeachers.length > 0 ? await prisma.course.findMany({
      where: {
        reviews: {
          some: { teacherId: { in: matchingTeachers.map(t => t.id) } },
        },
      },
      select: { id: true },
    }) : [];

    where.OR = [
      { name: { contains: search } },
      { typeId: { in: matchingTypes.map(t => t.id) } },
      { id: { in: coursesWithTag.map(c => c.id) } },
      { id: { in: coursesWithTeacher.map(c => c.id) } },
    ];
  }

  let orderBy: any = { createdAt: "desc" };
  if (sortBy === "reviews") {
    orderBy = { reviews: { _count: "desc" } };
  }

  const courses = await prisma.course.findMany({
    where,
    orderBy,
    include: {
      type: {
        include: { parent: true },
      },
      _count: {
        select: { reviews: true },
      },
    },
  });

  const coursesWithReviewCount = courses.map((course) => ({
    ...course,
    reviewCount: course._count.reviews,
    type: {
      ...course.type,
      fullName: course.type.parent
        ? `${course.type.parent.name} - ${course.type.name}`
        : course.type.name,
    },
  }));

  if (sortBy === "reviews") {
    coursesWithReviewCount.sort((a, b) => b.reviewCount - a.reviewCount);
  }

  return NextResponse.json(coursesWithReviewCount);
}

export async function POST(request: NextRequest) {
  const { name, description, typeId } = await request.json();
  if (!name || !typeId) {
    return NextResponse.json({ error: "课程名称和类型不能为空" }, { status: 400 });
  }
  const course = await prisma.course.create({
    data: {
      name: name.trim(),
      description: description?.trim() || null,
      typeId,
    },
    include: { type: { include: { parent: true } } },
  });
  return NextResponse.json({
    ...course,
    type: {
      ...course.type,
      fullName: course.type.parent
        ? `${course.type.parent.name} - ${course.type.name}`
        : course.type.name,
    },
  }, { status: 201 });
}

export async function DELETE(request: NextRequest) {
  const { id } = await request.json();
  if (!id) {
    return NextResponse.json({ error: "ID不能为空" }, { status: 400 });
  }

  const reviewCount = await prisma.review.count({
    where: { courseId: id },
  });

  if (reviewCount > 0) {
    return NextResponse.json(
      { error: "该课程有评价，请先删除评价" },
      { status: 400 }
    );
  }

  await prisma.course.delete({ where: { id } });
  return NextResponse.json({ success: true });
}
