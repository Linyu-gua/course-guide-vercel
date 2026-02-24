import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

function getUserAgent(request: NextRequest): string {
  const ua = request.headers.get("user-agent") || "unknown";
  const ip = request.headers.get("x-forwarded-for") || request.headers.get("x-real-ip") || "unknown";
  return `${ua}-${ip}`.slice(0, 200);
}

export async function POST(request: NextRequest) {
  const { reviewId } = await request.json();
  if (!reviewId) {
    return NextResponse.json({ error: "评价ID不能为空" }, { status: 400 });
  }

  const userAgent = getUserAgent(request);

  const existing = await prisma.reviewLike.findUnique({
    where: { reviewId_userAgent: { reviewId, userAgent } },
  });

  if (existing) {
    await prisma.reviewLike.delete({ where: { id: existing.id } });
    await prisma.review.update({
      where: { id: reviewId },
      data: { likeCount: { decrement: 1 } },
    });
    return NextResponse.json({ liked: false });
  } else {
    await prisma.reviewLike.create({
      data: { reviewId, userAgent },
    });
    await prisma.review.update({
      where: { id: reviewId },
      data: { likeCount: { increment: 1 } },
    });
    return NextResponse.json({ liked: true });
  }
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const reviewId = searchParams.get("reviewId");
  
  if (!reviewId) {
    return NextResponse.json({ error: "评价ID不能为空" }, { status: 400 });
  }

  const userAgent = getUserAgent(request);
  const existing = await prisma.reviewLike.findUnique({
    where: { reviewId_userAgent: { reviewId, userAgent } },
  });

  return NextResponse.json({ liked: !!existing });
}
