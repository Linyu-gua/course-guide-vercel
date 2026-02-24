import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { PrismaLibSql } from "@prisma/adapter-libsql";

const adapter = new PrismaLibSql({
  url: "file:./dev.db",
});

const prisma = new PrismaClient({ adapter });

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

async function main() {
  // 删除旧的系统类型
  const oldSystemTypes = [
    "思想政治理论课程",
    "理解自然",
    "理解社会",
    "创新思维与创新认识",
    "科学精神与科学方法",
    "中华文化与历史传承",
    "世界视野与文明交流",
    "社会热点与公民意识",
    "人生价值与心理健康",
    "计算机基础",
    "数学",
    "物理",
    "化学",
  ];
  
  for (const name of oldSystemTypes) {
    const existing = await prisma.courseType.findFirst({
      where: { name, parentId: null },
    });
    if (existing && !systemTypes.includes(name)) {
      const reviewCount = await prisma.review.count({
        where: { course: { typeId: existing.id } },
      });
      if (reviewCount === 0) {
        await prisma.courseType.delete({ where: { id: existing.id } });
      }
    }
  }

  // 创建或更新系统课程类型
  for (const name of systemTypes) {
    const existing = await prisma.courseType.findFirst({
      where: { name, parentId: null },
    });
    if (!existing) {
      await prisma.courseType.create({
        data: { name, isSystem: true, parentId: null },
      });
    } else if (!existing.isSystem) {
      await prisma.courseType.update({
        where: { id: existing.id },
        data: { isSystem: true },
      });
    }
  }

  // 创建专业课下的院系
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
      }
    }
  }

  console.log("初始化完成");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
