import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(request: NextRequest) {
  try {
    const data = await request.json();

    if (!data.version || !data.courseTypes) {
      return NextResponse.json({ error: "无效的导入文件格式" }, { status: 400 });
    }

    const results = {
      courseTypes: 0,
      courses: 0,
      teachers: 0,
      tags: 0,
      reviews: 0,
      errors: [] as string[],
    };

    const teacherMap = new Map<string, string>();
    const tagMap = new Map<string, string>();
    const typeMap = new Map<string, string>();

    // 导入教师
    if (data.teachers) {
      for (const t of data.teachers) {
        try {
          const existing = await prisma.teacher.findFirst({
            where: { name: t.name },
          });
          if (!existing) {
            const created = await prisma.teacher.create({
              data: { name: t.name },
            });
            teacherMap.set(t.name, created.id);
            results.teachers++;
          } else {
            teacherMap.set(t.name, existing.id);
          }
        } catch (e: any) {
          results.errors.push(`教师 ${t.name}: ${e.message}`);
        }
      }
    }

    // 导入标签
    if (data.tags) {
      for (const t of data.tags) {
        try {
          const existing = await prisma.tag.findFirst({
            where: { name: t.name },
          });
          if (!existing) {
            const created = await prisma.tag.create({
              data: { name: t.name },
            });
            tagMap.set(t.name, created.id);
            results.tags++;
          } else {
            tagMap.set(t.name, existing.id);
          }
        } catch (e: any) {
          results.errors.push(`标签 ${t.name}: ${e.message}`);
        }
      }
    }

    // 导入课程类型和课程
    for (const type of data.courseTypes) {
      try {
        let parentType = await prisma.courseType.findFirst({
          where: { name: type.name, parentId: null },
        });

        if (!parentType) {
          parentType = await prisma.courseType.create({
            data: {
              name: type.name,
              isSystem: type.isSystem || false,
            },
          });
          results.courseTypes++;
        }
        typeMap.set(type.name, parentType.id);

        // 导入子类型
        if (type.subTypes) {
          for (const sub of type.subTypes) {
            const existingSub = await prisma.courseType.findFirst({
              where: { name: sub.name, parentId: parentType.id },
            });
            if (!existingSub) {
              const createdSub = await prisma.courseType.create({
                data: {
                  name: sub.name,
                  isSystem: sub.isSystem || false,
                  parentId: parentType.id,
                },
              });
              results.courseTypes++;
            }
          }
        }

        // 导入课程
        if (type.courses) {
          for (const course of type.courses) {
            try {
              const existingCourse = await prisma.course.findFirst({
                where: { name: course.name, typeId: parentType.id },
              });

              if (!existingCourse) {
                const createdCourse = await prisma.course.create({
                  data: {
                    name: course.name,
                    description: course.description,
                    typeId: parentType.id,
                  },
                });
                results.courses++;

                // 导入评价
                if (course.reviews) {
                  for (const review of course.reviews) {
                    try {
                      let teacherId = null;
                      if (review.teacher && teacherMap.has(review.teacher)) {
                        teacherId = teacherMap.get(review.teacher);
                      } else if (review.teacher) {
                        let teacher = await prisma.teacher.findFirst({
                          where: { name: review.teacher },
                        });
                        if (!teacher) {
                          teacher = await prisma.teacher.create({
                            data: { name: review.teacher },
                          });
                          teacherMap.set(review.teacher, teacher.id);
                          results.teachers++;
                        }
                        teacherId = teacher.id;
                      }

                      const tagIds: string[] = [];
                      if (review.tags) {
                        for (const tagName of review.tags) {
                          let tagId = tagMap.get(tagName);
                          if (!tagId) {
                            let tag = await prisma.tag.findFirst({
                              where: { name: tagName },
                            });
                            if (!tag) {
                              tag = await prisma.tag.create({
                                data: { name: tagName },
                              });
                              tagMap.set(tagName, tag.id);
                              results.tags++;
                            }
                            tagId = tag.id;
                          }
                          tagIds.push(tagId);
                        }
                      }

                      await prisma.review.create({
                        data: {
                          content: review.content,
                          courseId: createdCourse.id,
                          teacherId,
                          likeCount: review.likeCount || 0,
                          tags: tagIds.length
                            ? {
                                create: tagIds.map((tagId) => ({ tagId })),
                              }
                            : undefined,
                        },
                      });
                      results.reviews++;

                      if (tagIds.length) {
                        await prisma.tag.updateMany({
                          where: { id: { in: tagIds } },
                          data: { count: { increment: 1 } },
                        });
                      }
                    } catch (e: any) {
                      results.errors.push(`评价导入失败: ${e.message}`);
                    }
                  }
                }
              }
            } catch (e: any) {
              results.errors.push(`课程 ${course.name}: ${e.message}`);
            }
          }
        }
      } catch (e: any) {
        results.errors.push(`课程类型 ${type.name}: ${e.message}`);
      }
    }

    return NextResponse.json({ success: true, results });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
