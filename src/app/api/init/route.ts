import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

const systemTypes = [
  "计算机",
  "语文",
  "理解艺术A",
  "理解艺术B",
  "体育俱乐部",
  "体育（大一大二）",
  "思政课必修",
  "思政课选修",
  "通识选修",
  "多元选修",
  "专业课",
  "英语",
  "其他必修环节",
  "本研贯通课程",
  "多语选修课程（二外、三外……）",
  "辅修",
  "微专业",
];

export async function GET() {
  try {
    const results = [];

    for (const name of systemTypes) {
      const existing = await prisma.courseType.findFirst({
        where: { name, parentId: null },
      });
      if (!existing) {
        const created = await prisma.courseType.create({
          data: { name, isSystem: true, parentId: null },
        });
        results.push({ name, action: "created", id: created.id });
      } else {
        results.push({ name, action: "exists", id: existing.id });
      }
    }

    const major = await prisma.courseType.findFirst({
      where: { name: "专业课", parentId: null },
    });

    if (major) {
      const departments = ["法学院", "欧洲学院"];
      for (const name of departments) {
        const existing = await prisma.courseType.findFirst({
          where: { name, parentId: major.id },
        });
        if (!existing) {
          await prisma.courseType.create({
            data: { name, parentId: major.id, isSystem: false },
          });
          results.push({ name: `专业课-${name}`, action: "created" });
        }
      }
    }

    return NextResponse.json({ success: true, results });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
