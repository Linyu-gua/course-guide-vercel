import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

async function ensureMajorType() {
  let major = await prisma.courseType.findFirst({
    where: { name: "专业课", parentId: null },
  });
  if (!major) {
    major = await prisma.courseType.create({
      data: { name: "专业课", isSystem: true },
    });
  }
  return major;
}

export async function GET() {
  await ensureMajorType();

  const types = await prisma.courseType.findMany({
    where: { parentId: null },
    orderBy: [{ createdAt: "asc" }],
    include: {
      subTypes: {
        orderBy: { createdAt: "asc" },
      },
    },
  });

  const typesWithReviewCount = await Promise.all(
    types.map(async (type) => {
      const reviewCount = await prisma.review.count({
        where: { course: { typeId: type.id } },
      });
      const subTypeReviewCount = await prisma.review.count({
        where: { course: { type: { parentId: type.id } } },
      });
      return {
        ...type,
        reviewCount: reviewCount + subTypeReviewCount,
        subTypes: await Promise.all(
          type.subTypes.map(async (sub) => {
            const subReviewCount = await prisma.review.count({
              where: { course: { typeId: sub.id } },
            });
            return { ...sub, reviewCount: subReviewCount };
          })
        ),
      };
    })
  );

  return NextResponse.json(typesWithReviewCount);
}

export async function POST(request: NextRequest) {
  const { name, parentId } = await request.json();
  if (!name || typeof name !== "string") {
    return NextResponse.json({ error: "名称不能为空" }, { status: 400 });
  }

  const existing = await prisma.courseType.findFirst({
    where: { name: name.trim(), parentId: parentId || null },
  });
  if (existing) {
    return NextResponse.json({ error: "类型名称已存在" }, { status: 400 });
  }

  const type = await prisma.courseType.create({
    data: { name: name.trim(), parentId: parentId || null, isSystem: false },
    include: { parent: true },
  });
  return NextResponse.json(type, { status: 201 });
}

export async function DELETE(request: NextRequest) {
  const { id } = await request.json();
  if (!id) {
    return NextResponse.json({ error: "ID不能为空" }, { status: 400 });
  }

  const type = await prisma.courseType.findUnique({
    where: { id },
    include: { subTypes: true },
  });

  if (!type) {
    return NextResponse.json({ error: "类型不存在" }, { status: 404 });
  }

  if (type.isSystem) {
    return NextResponse.json({ error: "系统类型无法删除" }, { status: 400 });
  }

  if (type.subTypes.length > 0) {
    return NextResponse.json({ error: "该类型下有子类型，请先删除子类型" }, { status: 400 });
  }

  const reviewCount = await prisma.review.count({
    where: { course: { typeId: id } },
  });

  if (reviewCount > 0) {
    return NextResponse.json(
      { error: "该类型下有评价，无法删除" },
      { status: 400 }
    );
  }

  await prisma.courseType.delete({ where: { id } });
  return NextResponse.json({ success: true });
}
