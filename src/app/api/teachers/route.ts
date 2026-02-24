import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const teachers = await prisma.teacher.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      _count: {
        select: { reviews: true },
      },
    },
  });

  const teachersWithReviewCount = teachers.map((teacher) => ({
    ...teacher,
    reviewCount: teacher._count.reviews,
  }));

  return NextResponse.json(teachersWithReviewCount);
}

export async function POST(request: NextRequest) {
  const { name } = await request.json();
  if (!name || typeof name !== "string") {
    return NextResponse.json({ error: "名称不能为空" }, { status: 400 });
  }
  const teacher = await prisma.teacher.create({
    data: { name: name.trim() },
  });
  return NextResponse.json(teacher, { status: 201 });
}

export async function DELETE(request: NextRequest) {
  const { id } = await request.json();
  if (!id) {
    return NextResponse.json({ error: "ID不能为空" }, { status: 400 });
  }

  const reviewCount = await prisma.review.count({
    where: { teacherId: id },
  });

  if (reviewCount > 1) {
    return NextResponse.json(
      { error: "该教师有多个评价，无法删除" },
      { status: 400 }
    );
  }

  if (reviewCount === 1) {
    return NextResponse.json(
      { error: "该教师有评价，请先删除评价" },
      { status: 400 }
    );
  }

  await prisma.teacher.delete({ where: { id } });
  return NextResponse.json({ success: true });
}
