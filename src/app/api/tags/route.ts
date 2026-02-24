import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const hot = searchParams.get("hot");

  if (hot === "true") {
    const tags = await prisma.tag.findMany({
      where: { count: { gt: 0 } },
      orderBy: { count: "desc" },
      take: 20,
    });
    return NextResponse.json(tags);
  }

  const tags = await prisma.tag.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      _count: {
        select: { reviews: true },
      },
    },
  });

  const tagsWithReviewCount = tags.map((tag) => ({
    ...tag,
    reviewCount: tag._count.reviews,
  }));

  return NextResponse.json(tagsWithReviewCount);
}

export async function POST(request: NextRequest) {
  const { name } = await request.json();
  if (!name || typeof name !== "string") {
    return NextResponse.json({ error: "标签名称不能为空" }, { status: 400 });
  }
  try {
    const tag = await prisma.tag.create({
      data: { name: name.trim().replace(/^#/, "") },
    });
    return NextResponse.json(tag, { status: 201 });
  } catch {
    return NextResponse.json({ error: "标签名称已存在" }, { status: 400 });
  }
}

export async function DELETE(request: NextRequest) {
  const { id } = await request.json();
  if (!id) {
    return NextResponse.json({ error: "ID不能为空" }, { status: 400 });
  }

  const reviewCount = await prisma.reviewTag.count({
    where: { tagId: id },
  });

  if (reviewCount > 1) {
    return NextResponse.json(
      { error: "该标签被多个评价使用，无法删除" },
      { status: 400 }
    );
  }

  if (reviewCount === 1) {
    return NextResponse.json(
      { error: "该标签正在被使用，请先删除相关评价" },
      { status: 400 }
    );
  }

  await prisma.tag.delete({ where: { id } });
  return NextResponse.json({ success: true });
}
