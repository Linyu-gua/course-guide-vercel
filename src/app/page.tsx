"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";

type CourseType = {
  id: string;
  name: string;
  fullName?: string;
  parentId?: string | null;
  isSystem?: boolean;
  reviewCount?: number;
  subTypes?: CourseType[];
  parent?: CourseType;
};
type Teacher = { id: string; name: string; reviewCount?: number };
type Tag = { id: string; name: string; count: number; reviewCount?: number };
type Course = {
  id: string;
  name: string;
  description: string | null;
  typeId: string;
  type: CourseType;
  reviewCount?: number;
};
type HelpDoc = { id: string; title: string; content: string; order: number; updatedAt: string };

export default function Home() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [types, setTypes] = useState<CourseType[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [tags, setTags] = useState<Tag[]>([]);
  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState<"search" | "type" | "teacher" | "tag" | "all">("search");
  const [sortBy, setSortBy] = useState<"recent" | "reviews">("reviews");
  const [selectedType, setSelectedType] = useState<string>("");
  const [selectedTeacher, setSelectedTeacher] = useState<string>("");
  const [selectedTag, setSelectedTag] = useState<string>("");

  const [showPanel, setShowPanel] = useState<string>("");
  const [newTypeName, setNewTypeName] = useState("");
  const [newTypeParentId, setNewTypeParentId] = useState<string>("");
  const [newTeacherName, setNewTeacherName] = useState("");
  const [newTagName, setNewTagName] = useState("");
  const [newCourseName, setNewCourseName] = useState("");
  const [newCourseDesc, setNewCourseDesc] = useState("");
  const [newCourseTypeId, setNewCourseTypeId] = useState("");
  const [batchCourseNames, setBatchCourseNames] = useState("");
  const [batchTeacherId, setBatchTeacherId] = useState("");
  const [batchTypeId, setBatchTypeId] = useState("");
  const [batchTeacherNames, setBatchTeacherNames] = useState("");
  const [batchTagNames, setBatchTagNames] = useState("");
  const [importing, setImporting] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [helpDocs, setHelpDocs] = useState<HelpDoc[]>([]);
  const [helpPassword, setHelpPassword] = useState("");
  const [helpAuthenticated, setHelpAuthenticated] = useState(false);
  const [editingDoc, setEditingDoc] = useState<HelpDoc | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editContent, setEditContent] = useState("");
  const [editOrder, setEditOrder] = useState(0);

  const fetchData = useCallback(async () => {
    const [typesRes, teachersRes, tagsRes] = await Promise.all([
      fetch("/api/course-types"),
      fetch("/api/teachers"),
      fetch("/api/tags"),
    ]);
    setTypes(await typesRes.json());
    setTeachers(await teachersRes.json());
    setTags(await tagsRes.json());
  }, []);

  const fetchCourses = useCallback(async () => {
    const params = new URLSearchParams();
    if (activeTab === "search" && search) {
      params.set("search", search);
    } else if (activeTab === "type" && selectedType) {
      params.set("typeId", selectedType);
    } else if (activeTab === "teacher" && selectedTeacher) {
      params.set("teacherId", selectedTeacher);
    } else if (activeTab === "tag" && selectedTag) {
      params.set("tagId", selectedTag);
    }
    params.set("sortBy", sortBy);
    const res = await fetch(`/api/courses?${params}`);
    setCourses(await res.json());
  }, [activeTab, search, selectedType, selectedTeacher, selectedTag, sortBy]);

  useEffect(() => {
    fetchData();
    fetch("/api/help").then((r) => r.json()).then(setHelpDocs);
  }, []);

  useEffect(() => {
    fetchCourses();
  }, [fetchCourses]);

  const getAllTypesFlat = (): CourseType[] => {
    const result: CourseType[] = [];
    const addTypes = (typeList: CourseType[]) => {
      for (const t of typeList) {
        result.push(t);
        if (t.subTypes && t.subTypes.length > 0) {
          addTypes(t.subTypes);
        }
      }
    };
    addTypes(types);
    return result;
  };

  const addType = async () => {
    if (!newTypeName.trim()) return;
    await fetch("/api/course-types", {
      method: "POST",
      body: JSON.stringify({ name: newTypeName, parentId: newTypeParentId || undefined }),
    });
    setNewTypeName("");
    setNewTypeParentId("");
    fetchData();
  };

  const deleteType = async (id: string) => {
    const findType = (typeList: CourseType[]): CourseType | undefined => {
      for (const t of typeList) {
        if (t.id === id) return t;
        if (t.subTypes) {
          const found = findType(t.subTypes);
          if (found) return found;
        }
      }
    };
    const type = findType(types);
    if (type?.isSystem) {
      alert("系统类型无法删除");
      return;
    }
    if (type?.subTypes && type.subTypes.length > 0) {
      alert("该类型下有子类型，请先删除子类型。");
      return;
    }
    if (type?.reviewCount && type.reviewCount > 0) {
      alert("该类型下有评价，无法删除。请先删除相关评价。");
      return;
    }
    if (!confirm("确定删除？")) return;
    const res = await fetch("/api/course-types", {
      method: "DELETE",
      body: JSON.stringify({ id }),
    });
    if (!res.ok) {
      const data = await res.json();
      alert(data.error || "删除失败");
    }
    fetchData();
  };

  const addTeacher = async () => {
    if (!newTeacherName.trim()) return;
    await fetch("/api/teachers", {
      method: "POST",
      body: JSON.stringify({ name: newTeacherName }),
    });
    setNewTeacherName("");
    fetchData();
  };

  const deleteTeacher = async (id: string) => {
    const teacher = teachers.find((t) => t.id === id);
    if (teacher?.reviewCount && teacher.reviewCount > 0) {
      alert("该教师有评价，无法删除。请先删除相关评价。");
      return;
    }
    if (!confirm("确定删除？")) return;
    const res = await fetch("/api/teachers", {
      method: "DELETE",
      body: JSON.stringify({ id }),
    });
    if (!res.ok) {
      const data = await res.json();
      alert(data.error || "删除失败");
    }
    fetchData();
  };

  const addTag = async () => {
    if (!newTagName.trim()) return;
    await fetch("/api/tags", {
      method: "POST",
      body: JSON.stringify({ name: newTagName }),
    });
    setNewTagName("");
    fetchData();
  };

  const deleteTag = async (id: string) => {
    const tag = tags.find((t) => t.id === id);
    if (tag?.reviewCount && tag.reviewCount > 0) {
      alert("该标签正在被使用，无法删除。请先删除相关评价。");
      return;
    }
    if (!confirm("确定删除？")) return;
    const res = await fetch("/api/tags", {
      method: "DELETE",
      body: JSON.stringify({ id }),
    });
    if (!res.ok) {
      const data = await res.json();
      alert(data.error || "删除失败");
    }
    fetchData();
  };

  const addCourse = async () => {
    if (!newCourseName.trim() || !newCourseTypeId) return;
    await fetch("/api/courses", {
      method: "POST",
      body: JSON.stringify({ name: newCourseName, description: newCourseDesc, typeId: newCourseTypeId }),
    });
    setNewCourseName("");
    setNewCourseDesc("");
    fetchData();
    fetchCourses();
  };

  const deleteCourse = async (id: string) => {
    const course = courses.find((c) => c.id === id);
    if (course?.reviewCount && course.reviewCount > 0) {
      alert("该课程有评价，无法删除。请先删除相关评价。");
      return;
    }
    if (!confirm("确定删除？")) return;
    const res = await fetch("/api/courses", {
      method: "DELETE",
      body: JSON.stringify({ id }),
    });
    if (!res.ok) {
      const data = await res.json();
      alert(data.error || "删除失败");
    }
    fetchCourses();
  };

  const handleExport = () => {
    window.open("/api/export", "_blank");
  };

  const batchAddTeachers = async () => {
    if (!batchTeacherNames.trim()) return;
    const names = batchTeacherNames.split(/[,，]/).map((s) => s.trim()).filter(Boolean);
    let added = 0;
    for (const name of names) {
      const res = await fetch("/api/teachers", {
        method: "POST",
        body: JSON.stringify({ name }),
      });
      if (res.ok) added++;
    }
    setBatchTeacherNames("");
    fetchData();
    alert(`成功添加 ${added} 个教师`);
  };

  const batchAddTags = async () => {
    if (!batchTagNames.trim()) return;
    const names = batchTagNames.split(/[,，]/).map((s) => s.trim()).filter(Boolean);
    let added = 0;
    for (const name of names) {
      const res = await fetch("/api/tags", {
        method: "POST",
        body: JSON.stringify({ name }),
      });
      if (res.ok) added++;
    }
    setBatchTagNames("");
    fetchData();
    alert(`成功添加 ${added} 个标签`);
  };

  const batchAddCourses = async () => {
    if (!batchCourseNames.trim() || !batchTypeId) {
      alert("请输入课程名称并选择课程类型");
      return;
    }
    const names = batchCourseNames.split(/[,，]/).map((s) => s.trim()).filter(Boolean);
    let added = 0;
    for (const name of names) {
      const res = await fetch("/api/courses", {
        method: "POST",
        body: JSON.stringify({ name, typeId: batchTypeId }),
      });
      if (res.ok) added++;
    }
    setBatchCourseNames("");
    setBatchTypeId("");
    fetchData();
    fetchCourses();
    alert(`成功添加 ${added} 门课程`);
  };

  const renderTypeTree = (typeList: CourseType[], depth = 0) => {
    return typeList.map((type) => (
      <div key={type.id}>
        <span
          className={`inline-flex items-center gap-1 px-2 py-1 rounded text-sm ${type.isSystem ? "bg-green-100 text-green-700" : "bg-gray-100"}`}
          style={{ marginLeft: depth * 16 }}
        >
          {type.isSystem && <span className="text-xs">★</span>}
          {type.name}
          {type.reviewCount && type.reviewCount > 0 && (
            <span className="text-xs text-gray-500">({type.reviewCount}评)</span>
          )}
          {!type.isSystem && (!type.reviewCount || type.reviewCount === 0) && (!type.subTypes || type.subTypes.length === 0) && (
            <button onClick={() => deleteType(type.id)} className="text-red-500 hover:text-red-700 ml-1">×</button>
          )}
        </span>
        {type.subTypes && type.subTypes.length > 0 && renderTypeTree(type.subTypes, depth + 1)}
      </div>
    ));
  };

  const allTypesFlat = getAllTypesFlat();

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow-sm">
        <div className="max-w-6xl mx-auto px-4 py-3">
          <h1 className="text-xl font-bold text-gray-900">SISUer选课指北</h1>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-4">
        <div className="bg-white rounded-lg p-4 shadow-sm mb-4">
          <div className="flex flex-wrap gap-2 mb-4">
            <button
              onClick={() => { setActiveTab("search"); setSelectedType(""); setSelectedTeacher(""); setSelectedTag(""); }}
              className={`px-4 py-2 rounded-lg text-sm font-medium ${activeTab === "search" ? "bg-blue-500 text-white" : "bg-gray-100 text-gray-700 hover:bg-gray-200"}`}
            >
              搜索
            </button>
            <button
              onClick={() => { setActiveTab("type"); setSearch(""); setSelectedType(""); setSelectedTeacher(""); setSelectedTag(""); }}
              className={`px-4 py-2 rounded-lg text-sm font-medium ${activeTab === "type" ? "bg-blue-500 text-white" : "bg-gray-100 text-gray-700 hover:bg-gray-200"}`}
            >
              课程类型
            </button>
            <button
              onClick={() => { setActiveTab("teacher"); setSearch(""); setSelectedType(""); setSelectedTeacher(""); setSelectedTag(""); }}
              className={`px-4 py-2 rounded-lg text-sm font-medium ${activeTab === "teacher" ? "bg-blue-500 text-white" : "bg-gray-100 text-gray-700 hover:bg-gray-200"}`}
            >
              教师
            </button>
            <button
              onClick={() => { setActiveTab("tag"); setSearch(""); setSelectedType(""); setSelectedTeacher(""); setSelectedTag(""); }}
              className={`px-4 py-2 rounded-lg text-sm font-medium ${activeTab === "tag" ? "bg-blue-500 text-white" : "bg-gray-100 text-gray-700 hover:bg-gray-200"}`}
            >
              标签
            </button>
            <button
              onClick={() => { setActiveTab("all"); setSearch(""); setSelectedType(""); setSelectedTeacher(""); setSelectedTag(""); }}
              className={`px-4 py-2 rounded-lg text-sm font-medium ${activeTab === "all" ? "bg-blue-500 text-white" : "bg-gray-100 text-gray-700 hover:bg-gray-200"}`}
            >
              全部课程
            </button>
          </div>

          {activeTab === "search" && (
            <div className="flex gap-2">
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="输入课程类型、课程名、教师或标签搜索..."
                className="flex-1 px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          )}

          {activeTab === "type" && (
            <div>
              <div className="flex flex-wrap gap-2">
                {types.map((type) => (
                  <button
                    key={type.id}
                    onClick={() => setSelectedType(selectedType === type.id ? "" : type.id)}
                    className={`px-3 py-1.5 rounded-lg text-sm ${selectedType === type.id ? "bg-blue-500 text-white" : "bg-gray-100 text-gray-700 hover:bg-gray-200"}`}
                  >
                    {type.isSystem && "★"}{type.name}
                    {type.subTypes && type.subTypes.length > 0 && ` (${type.subTypes.length})`}
                  </button>
                ))}
              </div>
              {selectedType && types.find(t => t.id === selectedType)?.subTypes && (
                <div className="mt-3 pt-3 border-t">
                  <span className="text-sm text-gray-500 mr-2">子类型：</span>
                  <div className="flex flex-wrap gap-2 mt-2">
                    {types.find(t => t.id === selectedType)?.subTypes?.map((sub) => (
                      <button
                        key={sub.id}
                        onClick={() => setSelectedType(sub.id)}
                        className={`px-2 py-1 rounded text-sm ${selectedType === sub.id ? "bg-blue-500 text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"}`}
                      >
                        {sub.name}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === "teacher" && (
            <div className="flex flex-wrap gap-2">
              {teachers.map((teacher) => (
                <button
                  key={teacher.id}
                  onClick={() => setSelectedTeacher(selectedTeacher === teacher.id ? "" : teacher.id)}
                  className={`px-3 py-1.5 rounded-lg text-sm ${selectedTeacher === teacher.id ? "bg-blue-500 text-white" : "bg-gray-100 text-gray-700 hover:bg-gray-200"}`}
                >
                  {teacher.name}
                </button>
              ))}
            </div>
          )}

          {activeTab === "tag" && (
            <div className="flex flex-wrap gap-2">
              {tags.map((tag) => (
                <button
                  key={tag.id}
                  onClick={() => setSelectedTag(selectedTag === tag.id ? "" : tag.id)}
                  className={`px-3 py-1.5 rounded-lg text-sm ${selectedTag === tag.id ? "bg-blue-500 text-white" : "bg-blue-100 text-blue-700 hover:bg-blue-200"}`}
                >
                  #{tag.name} ({tag.count})
                </button>
              ))}
            </div>
          )}

          {activeTab === "all" && (
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-500">排序：</span>
              <button
                onClick={() => setSortBy("reviews")}
                className={`px-3 py-1 rounded text-sm ${sortBy === "reviews" ? "bg-blue-500 text-white" : "bg-gray-100 text-gray-700 hover:bg-gray-200"}`}
              >
                按评价数
              </button>
              <button
                onClick={() => setSortBy("recent")}
                className={`px-3 py-1 rounded text-sm ${sortBy === "recent" ? "bg-blue-500 text-white" : "bg-gray-100 text-gray-700 hover:bg-gray-200"}`}
              >
                按时间
              </button>
            </div>
          )}
        </div>

        <div className="flex flex-wrap gap-2 mb-4">
          <button
            onClick={() => setShowPanel(showPanel === "manage" ? "" : "manage")}
            className={`px-3 py-1.5 rounded text-sm ${showPanel === "manage" ? "bg-blue-500 text-white" : "bg-white border"}`}
          >
            管理（增删）
          </button>
          <button
            onClick={handleExport}
            className="px-3 py-1.5 rounded text-sm bg-green-500 text-white hover:bg-green-600"
          >
            导出Excel
          </button>
          <button
            onClick={() => setShowHelp(!showHelp)}
            className={`px-3 py-1.5 rounded text-sm ${showHelp ? "bg-blue-500 text-white" : "bg-gray-100 text-gray-700 hover:bg-gray-200"}`}
          >
            帮助文档
          </button>
        </div>

        {showHelp && (
          <div className="bg-white rounded-lg p-4 shadow-sm mb-4 max-h-[500px] overflow-auto">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-bold text-lg">帮助文档</h2>
              {!helpAuthenticated && (
                <div className="flex gap-2 items-center">
                  <input
                    type="password"
                    value={helpPassword}
                    onChange={(e) => setHelpPassword(e.target.value)}
                    placeholder="输入密码编辑"
                    className="px-3 py-1 border rounded text-sm w-32"
                  />
                  <button
                    onClick={() => {
                      if (helpPassword === "qwerguaguagua") {
                        setHelpAuthenticated(true);
                        setHelpPassword("");
                      } else {
                        alert("密码错误");
                      }
                    }}
                    className="px-3 py-1 bg-blue-500 text-white rounded text-sm"
                  >
                    验证
                  </button>
                </div>
              )}
              {helpAuthenticated && (
                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      setEditingDoc({ id: "", title: "", content: "", order: helpDocs.length + 1, updatedAt: "" } as HelpDoc);
                      setEditTitle("");
                      setEditContent("");
                      setEditOrder(helpDocs.length + 1);
                    }}
                    className="px-3 py-1 bg-green-500 text-white rounded text-sm"
                  >
                    新增
                  </button>
                  <button
                    onClick={() => setHelpAuthenticated(false)}
                    className="px-3 py-1 bg-gray-300 text-gray-700 rounded text-sm"
                  >
                    退出编辑
                  </button>
                </div>
              )}
            </div>
            <div className="space-y-4">
              {helpDocs.map((doc) => (
                <div key={doc.id} className="border-b pb-3">
                  {editingDoc?.id === doc.id ? (
                    <div className="space-y-2">
                      <input
                        type="text"
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        placeholder="标题"
                        className="w-full px-3 py-2 border rounded text-sm"
                      />
                      <textarea
                        value={editContent}
                        onChange={(e) => setEditContent(e.target.value)}
                        placeholder="内容"
                        className="w-full px-3 py-2 border rounded text-sm"
                        rows={4}
                      />
                      <input
                        type="number"
                        value={editOrder}
                        onChange={(e) => setEditOrder(Number(e.target.value))}
                        placeholder="排序"
                        className="w-24 px-3 py-2 border rounded text-sm"
                      />
                      <div className="flex gap-2">
                        <button
                          onClick={async () => {
                            if (!editTitle.trim() || !editContent.trim()) {
                              alert("标题和内容不能为空");
                              return;
                            }
                            await fetch("/api/help", {
                              method: "PUT",
                              body: JSON.stringify({ id: doc.id, title: editTitle, content: editContent, order: editOrder }),
                            });
                            const res = await fetch("/api/help");
                            setHelpDocs(await res.json());
                            setEditingDoc(null);
                          }}
                          className="px-3 py-1 bg-blue-500 text-white rounded text-sm"
                        >
                          保存
                        </button>
                        <button
                          onClick={() => setEditingDoc(null)}
                          className="px-3 py-1 bg-gray-300 text-gray-700 rounded text-sm"
                        >
                          取消
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-start justify-between">
                        <h3 className="font-semibold text-blue-600">{doc.title}</h3>
                        {helpAuthenticated && (
                          <div className="flex gap-1">
                            <button
                              onClick={() => {
                                setEditingDoc(doc);
                                setEditTitle(doc.title);
                                setEditContent(doc.content);
                                setEditOrder(doc.order);
                              }}
                              className="text-blue-500 text-sm hover:underline"
                            >
                              编辑
                            </button>
                            <button
                              onClick={async () => {
                                if (!confirm("确定删除？")) return;
                                await fetch("/api/help", {
                                  method: "DELETE",
                                  body: JSON.stringify({ id: doc.id }),
                                });
                                const res = await fetch("/api/help");
                                setHelpDocs(await res.json());
                              }}
                              className="text-red-500 text-sm hover:underline ml-2"
                            >
                              删除
                            </button>
                          </div>
                        )}
                      </div>
                      <p className="text-sm text-gray-600 mt-1 whitespace-pre-wrap">{doc.content}</p>
                      <p className="text-xs text-gray-400 mt-2">更新于 {new Date(doc.updatedAt).toLocaleDateString("zh-CN")}</p>
                    </>
                  )}
                </div>
              ))}
              {editingDoc?.id === "" && (
                <div className="border-b pb-3 space-y-2">
                  <input
                    type="text"
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    placeholder="标题"
                    className="w-full px-3 py-2 border rounded text-sm"
                  />
                  <textarea
                    value={editContent}
                    onChange={(e) => setEditContent(e.target.value)}
                    placeholder="内容"
                    className="w-full px-3 py-2 border rounded text-sm"
                    rows={4}
                  />
                  <input
                    type="number"
                    value={editOrder}
                    onChange={(e) => setEditOrder(Number(e.target.value))}
                    placeholder="排序"
                    className="w-24 px-3 py-2 border rounded text-sm"
                  />
                  <div className="flex gap-2">
                    <button
                      onClick={async () => {
                        if (!editTitle.trim() || !editContent.trim()) {
                          alert("标题和内容不能为空");
                          return;
                        }
                        await fetch("/api/help", {
                          method: "POST",
                          body: JSON.stringify({ title: editTitle, content: editContent, order: editOrder }),
                        });
                        const res = await fetch("/api/help");
                        setHelpDocs(await res.json());
                        setEditingDoc(null);
                      }}
                      className="px-3 py-1 bg-green-500 text-white rounded text-sm"
                    >
                      添加
                    </button>
                    <button
                      onClick={() => setEditingDoc(null)}
                      className="px-3 py-1 bg-gray-300 text-gray-700 rounded text-sm"
                    >
                      取消
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {showPanel === "manage" && (
          <div className="bg-white rounded-lg p-4 shadow-sm mb-4 space-y-4">
            <div>
              <h3 className="font-medium mb-2">课程类型</h3>
              <div className="flex flex-col sm:flex-row gap-2 mb-2">
                <input
                  type="text"
                  value={newTypeName}
                  onChange={(e) => setNewTypeName(e.target.value)}
                  placeholder="输入类型名称"
                  className="flex-1 px-3 py-2 border rounded-lg text-sm"
                />
                <select
                  value={newTypeParentId}
                  onChange={(e) => setNewTypeParentId(e.target.value)}
                  className="px-3 py-2 border rounded-lg text-sm"
                >
                  <option value="">添加到顶级</option>
                  {types.filter((t) => t.name === "专业课").map((t) => (
                    <option key={t.id} value={t.id}>{t.name}（添加院系）</option>
                  ))}
                </select>
                <button onClick={addType} className="px-4 py-2 bg-blue-500 text-white rounded-lg text-sm">添加</button>
              </div>
              <div className="space-y-1 max-h-40 overflow-auto">{renderTypeTree(types)}</div>
            </div>

            <div>
              <h3 className="font-medium mb-2">教师</h3>
              <div className="flex gap-2 mb-2">
                <input
                  type="text"
                  value={newTeacherName}
                  onChange={(e) => setNewTeacherName(e.target.value)}
                  placeholder="单个添加"
                  className="flex-1 px-3 py-2 border rounded-lg text-sm"
                  onKeyDown={(e) => e.key === "Enter" && addTeacher()}
                />
                <button onClick={addTeacher} className="px-4 py-2 bg-blue-500 text-white rounded-lg text-sm">添加</button>
              </div>
              <div className="flex gap-2 mb-2">
                <input
                  type="text"
                  value={batchTeacherNames}
                  onChange={(e) => setBatchTeacherNames(e.target.value)}
                  placeholder="批量添加：张三,李四,王五"
                  className="flex-1 px-3 py-2 border rounded-lg text-sm"
                />
                <button onClick={batchAddTeachers} className="px-4 py-2 bg-purple-500 text-white rounded-lg text-sm">批量添加</button>
              </div>
              <div className="flex flex-wrap gap-2">
                {teachers.map((t) => (
                  <span key={t.id} className="inline-flex items-center gap-1 px-2 py-1 bg-gray-100 rounded text-sm">
                    {t.name}
                    {(!t.reviewCount || t.reviewCount === 0) && (
                      <button onClick={() => deleteTeacher(t.id)} className="text-red-500 hover:text-red-700">×</button>
                    )}
                  </span>
                ))}
              </div>
            </div>

            <div>
              <h3 className="font-medium mb-2">标签</h3>
              <div className="flex gap-2 mb-2">
                <input
                  type="text"
                  value={newTagName}
                  onChange={(e) => setNewTagName(e.target.value)}
                  placeholder="单个添加"
                  className="flex-1 px-3 py-2 border rounded-lg text-sm"
                  onKeyDown={(e) => e.key === "Enter" && addTag()}
                />
                <button onClick={addTag} className="px-4 py-2 bg-blue-500 text-white rounded-lg text-sm">添加</button>
              </div>
              <div className="flex gap-2 mb-2">
                <input
                  type="text"
                  value={batchTagNames}
                  onChange={(e) => setBatchTagNames(e.target.value)}
                  placeholder="批量添加：给分宽松,水课,作业少"
                  className="flex-1 px-3 py-2 border rounded-lg text-sm"
                />
                <button onClick={batchAddTags} className="px-4 py-2 bg-purple-500 text-white rounded-lg text-sm">批量添加</button>
              </div>
              <div className="flex flex-wrap gap-2">
                {tags.map((t) => (
                  <span key={t.id} className="inline-flex items-center gap-1 px-2 py-1 bg-blue-100 text-blue-700 rounded text-sm">
                    #{t.name}
                    {(!t.reviewCount || t.reviewCount === 0) && (
                      <button onClick={() => deleteTag(t.id)} className="text-red-500 hover:text-red-700">×</button>
                    )}
                  </span>
                ))}
              </div>
            </div>

            <div>
              <h3 className="font-medium mb-2">课程</h3>
              <div className="space-y-2 mb-4">
                <div className="text-sm text-gray-500">单个添加：</div>
                <input
                  type="text"
                  value={newCourseName}
                  onChange={(e) => setNewCourseName(e.target.value)}
                  placeholder="输入课程名称"
                  className="w-full px-3 py-2 border rounded-lg text-sm"
                />
                <div className="flex gap-2">
                  <select
                    value={newCourseTypeId}
                    onChange={(e) => setNewCourseTypeId(e.target.value)}
                    className="flex-1 px-3 py-2 border rounded-lg text-sm"
                  >
                    <option value="">选择类型</option>
                    {allTypesFlat.map((type) => (
                      <option key={type.id} value={type.id}>
                        {type.parentId ? `└ ${type.name}` : type.name}
                      </option>
                    ))}
                  </select>
                  <button onClick={addCourse} className="px-4 py-2 bg-blue-500 text-white rounded-lg text-sm">添加</button>
                </div>
                <textarea
                  value={newCourseDesc}
                  onChange={(e) => setNewCourseDesc(e.target.value)}
                  placeholder="课程描述（可选）"
                  className="w-full px-3 py-2 border rounded-lg text-sm"
                  rows={2}
                />
              </div>
              <div className="border-t pt-4 mt-4">
                <div className="text-sm text-gray-500 mb-2">批量添加课程：</div>
                <textarea
                  value={batchCourseNames}
                  onChange={(e) => setBatchCourseNames(e.target.value)}
                  placeholder="用逗号分隔多个课程名，如：综合英语,现代汉语,古代文学"
                  className="w-full px-3 py-2 border rounded-lg text-sm"
                  rows={2}
                />
                <div className="flex gap-2 mt-2">
                  <select
                    value={batchTypeId}
                    onChange={(e) => setBatchTypeId(e.target.value)}
                    className="flex-1 px-3 py-2 border rounded-lg text-sm"
                  >
                    <option value="">选择课程类型</option>
                    {allTypesFlat.map((type) => (
                      <option key={type.id} value={type.id}>
                        {type.parentId ? `└ ${type.name}` : type.name}
                      </option>
                    ))}
                  </select>
                  <button onClick={batchAddCourses} className="px-4 py-2 bg-purple-500 text-white rounded-lg text-sm">批量添加</button>
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="mb-4 text-sm text-gray-500">
          {activeTab === "search" && search && `搜索"${search}"`}
          {activeTab === "type" && selectedType && `类型：${allTypesFlat.find(t => t.id === selectedType)?.name}`}
          {activeTab === "teacher" && selectedTeacher && `教师：${teachers.find(t => t.id === selectedTeacher)?.name}`}
          {activeTab === "tag" && selectedTag && `标签：${tags.find(t => t.id === selectedTag)?.name}`}
          {activeTab === "all" && "全部课程"}
          {" - "}
          {courses.length} 门课程
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {courses.length === 0 ? (
            <div className="col-span-full text-center py-8 text-gray-500">
              暂无课程
            </div>
          ) : (
            courses.map((course) => (
              <div key={course.id} className="bg-white rounded-lg p-4 shadow-sm hover:shadow-md transition-shadow relative group">
                {(!course.reviewCount || course.reviewCount === 0) && (
                  <button
                    onClick={() => deleteCourse(course.id)}
                    className="absolute top-2 right-2 text-red-400 hover:text-red-600 opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    ×
                  </button>
                )}
                <Link href={`/courses/${course.id}`}>
                  <span className="text-xs text-blue-600 font-medium">{course.type.fullName || course.type.name}</span>
                  <h3 className="font-semibold text-gray-900 mt-1">{course.name}</h3>
                  {course.description && (
                    <p className="text-sm text-gray-500 mt-1 line-clamp-2">{course.description}</p>
                  )}
                  <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded mt-2 inline-block">
                    {course.reviewCount || 0} 条评价
                  </span>
                </Link>
              </div>
            ))
          )}
        </div>
      </main>
    </div>
  );
}
