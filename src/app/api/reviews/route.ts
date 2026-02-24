import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const courseId = searchParams.get("courseId");
  const tagId = searchParams.get("tagId");

  const where: any = {};

  if (courseId) {
    where.courseId = courseId;
  }

  if (tagId) {
    where.tags = {
      some: {
        tagId: tagId,
      },
    };
  }

  const reviews = await prisma.review.findMany({
    where,
    orderBy: { createdAt: "desc" },
    include: {
      course: {
        include: { type: true },
      },
      teacher: true,
      tags: {
        include: { tag: true },
      },
    },
  });

  const formattedReviews = reviews.map((review) => ({
    ...review,
    tags: review.tags.map((t) => t.tag),
  }));

  return NextResponse.json(formattedReviews);
}

export async function POST(request: NextRequest) {
  const { courseId, teacherId, content, tagIds } = await request.json();

  if (!courseId || !content) {
    return NextResponse.json({ error: "课程和内容不能为空" }, { status: 400 });
  }

  const review = await prisma.review.create({
    data: {
      courseId,
      teacherId: teacherId || null,
      content: content.trim(),
      tags: tagIds?.length
        ? {
            create: tagIds.map((tagId: string) => ({
              tagId,
            })),
          }
        : undefined,
    },
    include: {
      course: { include: { type: true } },
      teacher: true,
      tags: { include: { tag: true } },
    },
  });

  if (tagIds?.length) {
    await prisma.tag.updateMany({
      where: { id: { in: tagIds } },
      data: { count: { increment: 1 } },
    });
  }

  const formattedReview = {
    ...review,
    tags: review.tags.map((t) => t.tag),
  };

  return NextResponse.json(formattedReview, { status: 201 });
}

export async function PUT(request: NextRequest) {
  const { id, content, tagIds, teacherId } = await request.json();

  if (!id || !content) {
    return NextResponse.json({ error: "ID和内容不能为空" }, { status: 400 });
  }

  const oldReview = await prisma.review.findUnique({
    where: { id },
    include: { tags: true },
  });

  if (oldReview?.tags.length) {
    const oldTagIds = oldReview.tags.map((t) => t.tagId);
    await prisma.tag.updateMany({
      where: { id: { in: oldTagIds } },
      data: { count: { decrement: 1 } },
    });
  }

  await prisma.reviewTag.deleteMany({
    where: { reviewId: id },
  });

  const review = await prisma.review.update({
    where: { id },
    data: {
      content: content.trim(),
      teacherId: teacherId || null,
      tags: tagIds?.length
        ? {
            create: tagIds.map((tagId: string) => ({
              tagId,
            })),
          }
        : undefined,
    },
    include: {
      course: { include: { type: true } },
      teacher: true,
      tags: { include: { tag: true } },
    },
  });

  if (tagIds?.length) {
    await prisma.tag.updateMany({
      where: { id: { in: tagIds } },
      data: { count: { increment: 1 } },
    });
  }

  const formattedReview = {
    ...review,
    tags: review.tags.map((t) => t.tag),
  };

  return NextResponse.json(formattedReview);
}

export async function DELETE(request: NextRequest) {
  const { id } = await request.json();
  if (!id) {
    return NextResponse.json({ error: "ID不能为空" }, { status: 400 });
  }

  const review = await prisma.review.findUnique({
    where: { id },
    include: { tags: true },
  });

  if (review?.tags.length) {
    const tagIds = review.tags.map((t) => t.tagId);
    await prisma.tag.updateMany({
      where: { id: { in: tagIds } },
      data: { count: { decrement: 1 } },
    });
  }

  await prisma.review.delete({ where: { id } });
  return NextResponse.json({ success: true });
}
