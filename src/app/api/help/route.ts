import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

const DEFAULT_DOCS = [
  {
    title: "功能介绍",
    content: "本SISUer选课指北帮助您查看课程评价、筛选课程、管理课程信息。\n\n主要功能：\n- 按类型/教师/标签筛选课程\n- 搜索课程\n- 查看和发表匿名评价\n- 点赞评价\n- 导出数据为Excel",
    order: 1,
  },
  {
    title: "搜索课程",
    content: "在首页顶部选择「搜索」，输入关键词即可搜索课程类型、课程名、教师或标签。\n\n例如输入「英语」会显示所有含英语的课程和类型。",
    order: 2,
  },
  {
    title: "分类浏览",
    content: "- 课程类型：点击类型查看该类型下的课程\n- 教师：按教师筛选\n- 标签：按标签如#给分宽松筛选\n- 全部课程：按评价数排序查看",
    order: 3,
  },
  {
    title: "写评价",
    content: "1. 点击课程进入详情页\n2. 点击「写评价」\n3. 输入评价内容\n4. 可选择/新增教师\n5. 添加标签（输入#标签名后按空格）\n6. 提交",
    order: 4,
  },
  {
    title: "管理功能",
    content: "点击「管理（增删）」可以：\n- 添加/删除课程类型\n- 批量添加教师/标签/课程\n- 删除无评价的条目",
    order: 5,
  },
  {
    title: "导出Excel",
    content: "点击「导出Excel」下载xlsx文件，按课程类型分工作表，包含所有评价信息。",
    order: 6,
  },
];

export async function GET() {
  let docs = await prisma.helpDoc.findMany({ orderBy: { order: "asc" } });
  
  if (docs.length === 0) {
    await prisma.helpDoc.createMany({ data: DEFAULT_DOCS });
    docs = await prisma.helpDoc.findMany({ orderBy: { order: "asc" } });
  }
  
  return NextResponse.json(docs);
}

export async function POST(request: NextRequest) {
  const { title, content, order } = await request.json();
  if (!title || !content) {
    return NextResponse.json({ error: "标题和内容不能为空" }, { status: 400 });
  }
  const doc = await prisma.helpDoc.create({
    data: { title, content, order: order || 0 },
  });
  return NextResponse.json(doc, { status: 201 });
}

export async function PUT(request: NextRequest) {
  const { id, title, content, order } = await request.json();
  if (!id) {
    return NextResponse.json({ error: "ID不能为空" }, { status: 400 });
  }
  const doc = await prisma.helpDoc.update({
    where: { id },
    data: { title, content, order },
  });
  return NextResponse.json(doc);
}

export async function DELETE(request: NextRequest) {
  const { id } = await request.json();
  if (!id) {
    return NextResponse.json({ error: "ID不能为空" }, { status: 400 });
  }
  await prisma.helpDoc.delete({ where: { id } });
  return NextResponse.json({ success: true });
}
