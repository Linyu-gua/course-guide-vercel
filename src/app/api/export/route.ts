import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import * as XLSX from "xlsx";

export async function GET() {
  const types = await prisma.courseType.findMany({
    where: { parentId: null },
    include: {
      subTypes: true,
      courses: {
        include: {
          reviews: {
            include: {
              teacher: true,
              tags: { include: { tag: true } },
            },
          },
        },
      },
    },
    orderBy: { name: "asc" },
  });

  const workbook = XLSX.utils.book_new();

  for (const type of types) {
    const rows: any[] = [];
    rows.push(["课程名称", "教师", "评价内容", "标签", "点赞数", "评价时间"]);

    for (const course of type.courses) {
      if (course.reviews.length === 0) {
        rows.push([course.name, "", "", "", "", ""]);
      } else {
        for (const review of course.reviews) {
          rows.push([
            course.name,
            review.teacher?.name || "",
            review.content,
            review.tags.map((t) => "#" + t.tag.name).join(" "),
            review.likeCount,
            new Date(review.createdAt).toLocaleDateString("zh-CN"),
          ]);
        }
      }
    }

    if (type.subTypes) {
      for (const sub of type.subTypes) {
        const subType = await prisma.courseType.findUnique({
          where: { id: sub.id },
          include: {
            courses: {
              include: {
                reviews: {
                  include: {
                    teacher: true,
                    tags: { include: { tag: true } },
                  },
                },
              },
            },
          },
        });

        if (subType?.courses) {
          for (const course of subType.courses) {
            if (course.reviews.length === 0) {
              rows.push([`${type.name}-${sub.name}: ${course.name}`, "", "", "", "", ""]);
            } else {
              for (const review of course.reviews) {
                rows.push([
                  `${type.name}-${sub.name}: ${course.name}`,
                  review.teacher?.name || "",
                  review.content,
                  review.tags.map((t) => "#" + t.tag.name).join(" "),
                  review.likeCount,
                  new Date(review.createdAt).toLocaleDateString("zh-CN"),
                ]);
              }
            }
          }
        }
      }
    }

    const safeName = type.name.replace(/[\\/:*?"<>|]/g, "_").slice(0, 31);
    const worksheet = XLSX.utils.aoa_to_sheet(rows);
    worksheet["!cols"] = [{ wch: 30 }, { wch: 15 }, { wch: 50 }, { wch: 20 }, { wch: 8 }, { wch: 12 }];
    XLSX.utils.book_append_sheet(workbook, worksheet, safeName);
  }

  const buffer = XLSX.write(workbook, { type: "buffer", bookType: "xlsx" });

  return new NextResponse(buffer, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="course-guide-${new Date().toISOString().slice(0, 10)}.xlsx"`,
    },
  });
}
