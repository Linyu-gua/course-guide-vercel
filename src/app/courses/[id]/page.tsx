"use client";

import { useState, useEffect, use, useRef } from "react";
import Link from "next/link";

type CourseType = { id: string; name: string };
type Teacher = { id: string; name: string };
type Tag = { id: string; name: string; count: number };
type Course = {
  id: string;
  name: string;
  description: string | null;
  type: CourseType;
  _count: { reviews: number };
};

type Review = {
  id: string;
  content: string;
  teacherId: string | null;
  teacher: Teacher | null;
  tags: Tag[];
  likeCount: number;
  createdAt: string;
};

const MY_REVIEWS_KEY = "my_review_ids";
const MAX_TAGS = 8;

function getMyReviewIds(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const stored = localStorage.getItem(MY_REVIEWS_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch {
    return [];
  }
}

function addMyReviewId(id: string) {
  const ids = getMyReviewIds();
  if (!ids.includes(id)) {
    ids.push(id);
    localStorage.setItem(MY_REVIEWS_KEY, JSON.stringify(ids));
  }
}

function removeMyReviewId(id: string) {
  const ids = getMyReviewIds();
  const newIds = ids.filter((i) => i !== id);
  localStorage.setItem(MY_REVIEWS_KEY, JSON.stringify(newIds));
}

function TeacherInput({
  teachers,
  selectedTeacher,
  onSelect,
  onAddNew,
}: {
  teachers: Teacher[];
  selectedTeacher: Teacher | null;
  onSelect: (teacher: Teacher | null) => void;
  onAddNew: (name: string) => Promise<Teacher | null>;
}) {
  const [search, setSearch] = useState("");
  const [showDropdown, setShowDropdown] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  const filteredTeachers = search.trim()
    ? teachers.filter((t) => t.name.toLowerCase().includes(search.toLowerCase()))
    : [];

  const exactMatch = teachers.find(
    (t) => t.name.toLowerCase() === search.trim().toLowerCase()
  );

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setShowDropdown(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSelect = (teacher: Teacher) => {
    onSelect(teacher);
    setSearch("");
    setShowDropdown(false);
  };

  const handleAddNew = async () => {
    if (!search.trim()) return;
    const newTeacher = await onAddNew(search.trim());
    if (newTeacher) {
      onSelect(newTeacher);
      setSearch("");
      setShowDropdown(false);
    }
  };

  const handleClear = () => {
    onSelect(null);
    setSearch("");
  };

  return (
    <div ref={ref} className="relative">
      {selectedTeacher ? (
        <div className="flex items-center justify-between px-3 py-2 border rounded-lg bg-gray-50">
          <span className="text-gray-900">{selectedTeacher.name}</span>
          <button
            onClick={handleClear}
            className="text-gray-400 hover:text-gray-600"
          >
            ×
          </button>
        </div>
      ) : (
        <input
          type="text"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setShowDropdown(true);
          }}
          onFocus={() => setShowDropdown(true)}
          placeholder="搜索或添加教师（可选）"
          className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      )}
      {showDropdown && search.trim() && !selectedTeacher && (
        <div className="absolute z-10 w-full mt-1 bg-white border rounded-lg shadow-lg max-h-48 overflow-auto">
          {filteredTeachers.length > 0 ? (
            filteredTeachers.map((t) => (
              <div
                key={t.id}
                className="px-3 py-2 hover:bg-gray-100 cursor-pointer"
                onClick={() => handleSelect(t)}
              >
                {t.name}
              </div>
            ))
          ) : (
            <div className="px-3 py-2 text-gray-400">未找到匹配的教师</div>
          )}
          {!exactMatch && search.trim() && (
            <div
              className="px-3 py-2 hover:bg-blue-50 cursor-pointer text-blue-600 border-t"
              onClick={handleAddNew}
            >
              + 添加新教师 "{search.trim()}"
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function CourseDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [course, setCourse] = useState<Course | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [allTags, setAllTags] = useState<Tag[]>([]);
  const [hotTags, setHotTags] = useState<Tag[]>([]);
  const [selectedTagFilter, setSelectedTagFilter] = useState<string>("");
  const [myReviewIds, setMyReviewIds] = useState<string[]>([]);
  const [likedReviews, setLikedReviews] = useState<Set<string>>(new Set());
  const [sortBy, setSortBy] = useState<"recent" | "likes">("recent");

  const [showForm, setShowForm] = useState(false);
  const [formContent, setFormContent] = useState("");
  const [formTeacher, setFormTeacher] = useState<Teacher | null>(null);
  const [formSelectedTags, setFormSelectedTags] = useState<Tag[]>([]);
  const [formTagInput, setFormTagInput] = useState("");

  const [editingReview, setEditingReview] = useState<Review | null>(null);
  const [editContent, setEditContent] = useState("");
  const [editTeacher, setEditTeacher] = useState<Teacher | null>(null);
  const [editSelectedTags, setEditSelectedTags] = useState<Tag[]>([]);
  const [editTagInput, setEditTagInput] = useState("");

  useEffect(() => {
    setMyReviewIds(getMyReviewIds());
    fetch(`/api/courses`).then((r) => r.json()).then((courses: any[]) => {
      const found = courses.find((c) => c.id === id);
      if (found) setCourse(found);
    });
    fetch("/api/teachers").then((r) => r.json()).then(setTeachers);
    fetch("/api/tags").then((r) => r.json()).then(setAllTags);
    fetch("/api/tags?hot=true").then((r) => r.json()).then(setHotTags);
  }, [id]);

  useEffect(() => {
    const params = new URLSearchParams();
    params.set("courseId", id);
    if (selectedTagFilter) params.set("tagId", selectedTagFilter);
    fetch(`/api/reviews?${params}`).then((r) => r.json()).then((data: Review[]) => {
      let sorted = [...data];
      if (sortBy === "likes") {
        sorted.sort((a, b) => b.likeCount - a.likeCount);
      } else {
        sorted.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      }
      setReviews(sorted);
    });
  }, [id, selectedTagFilter, sortBy]);

  const refreshTags = async () => {
    const [tagsRes, hotTagsRes] = await Promise.all([
      fetch("/api/tags"),
      fetch("/api/tags?hot=true"),
    ]);
    setAllTags(await tagsRes.json());
    setHotTags(await hotTagsRes.json());
  };

  const refreshTeachers = async () => {
    const res = await fetch("/api/teachers");
    setTeachers(await res.json());
  };

  const addNewTeacher = async (name: string): Promise<Teacher | null> => {
    const res = await fetch("/api/teachers", {
      method: "POST",
      body: JSON.stringify({ name }),
    });
    if (res.ok) {
      const teacher = await res.json();
      await refreshTeachers();
      return teacher;
    }
    return null;
  };

  const findOrCreateTag = async (name: string): Promise<Tag | null> => {
    const cleanName = name.trim().replace(/^#/, "");
    if (!cleanName) return null;

    const existing = allTags.find((t) => t.name.toLowerCase() === cleanName.toLowerCase());
    if (existing) return existing;

    const res = await fetch("/api/tags", {
      method: "POST",
      body: JSON.stringify({ name: cleanName }),
    });
    if (res.ok) {
      const tag = await res.json();
      await refreshTags();
      return tag;
    }
    return null;
  };

  const handleTagInput = async (
    input: string,
    setInput: (v: string) => void,
    selectedTags: Tag[],
    setSelectedTags: (tags: Tag[]) => void
  ) => {
    if (input.includes(" ") || input.includes("　")) {
      const tagName = input.replace(/[ 　]/g, "");
      if (tagName && selectedTags.length < MAX_TAGS) {
        const tag = await findOrCreateTag(tagName);
        if (tag && !selectedTags.find((t) => t.id === tag.id)) {
          setSelectedTags([...selectedTags, tag]);
        }
      }
      setInput("");
    } else {
      setInput(input);
    }
  };

  const removeTag = (tagId: string, selectedTags: Tag[], setSelectedTags: (tags: Tag[]) => void) => {
    setSelectedTags(selectedTags.filter((t) => t.id !== tagId));
  };

  const toggleExistingTag = (
    tag: Tag,
    selectedTags: Tag[],
    setSelectedTags: (tags: Tag[]) => void
  ) => {
    if (selectedTags.find((t) => t.id === tag.id)) {
      setSelectedTags(selectedTags.filter((t) => t.id !== tag.id));
    } else if (selectedTags.length < MAX_TAGS) {
      setSelectedTags([...selectedTags, tag]);
    }
  };

  const toggleLike = async (reviewId: string) => {
    const res = await fetch("/api/likes", {
      method: "POST",
      body: JSON.stringify({ reviewId }),
    });
    const { liked } = await res.json();

    setLikedReviews((prev) => {
      const next = new Set(prev);
      if (liked) {
        next.add(reviewId);
      } else {
        next.delete(reviewId);
      }
      return next;
    });

    setReviews((prev) =>
      prev.map((r) =>
        r.id === reviewId
          ? { ...r, likeCount: r.likeCount + (liked ? 1 : -1) }
          : r
      )
    );
  };

  const submitReview = async () => {
    if (!formContent.trim()) return;

    const res = await fetch("/api/reviews", {
      method: "POST",
      body: JSON.stringify({
        courseId: id,
        teacherId: formTeacher?.id || null,
        content: formContent,
        tagIds: formSelectedTags.map((t) => t.id),
      }),
    });
    const review = await res.json();
    addMyReviewId(review.id);
    setMyReviewIds(getMyReviewIds());

    setFormContent("");
    setFormTeacher(null);
    setFormSelectedTags([]);
    setFormTagInput("");
    setShowForm(false);

    const params = new URLSearchParams();
    params.set("courseId", id);
    fetch(`/api/reviews?${params}`).then((r) => r.json()).then(setReviews);
  };

  const startEdit = (review: Review) => {
    if (!myReviewIds.includes(review.id)) return;
    setEditingReview(review);
    setEditContent(review.content);
    setEditTeacher(review.teacher);
    setEditSelectedTags(review.tags);
    setEditTagInput("");
  };

  const saveEdit = async () => {
    if (!editingReview || !editContent.trim()) return;

    await fetch("/api/reviews", {
      method: "PUT",
      body: JSON.stringify({
        id: editingReview.id,
        content: editContent,
        teacherId: editTeacher?.id || null,
        tagIds: editSelectedTags.map((t) => t.id),
      }),
    });
    setEditingReview(null);
    const params = new URLSearchParams();
    params.set("courseId", id);
    fetch(`/api/reviews?${params}`).then((r) => r.json()).then(setReviews);
  };

  const deleteReview = async (reviewId: string) => {
    if (!myReviewIds.includes(reviewId)) return;
    if (!confirm("确定删除此评价？")) return;
    await fetch("/api/reviews", {
      method: "DELETE",
      body: JSON.stringify({ id: reviewId }),
    });
    removeMyReviewId(reviewId);
    setMyReviewIds(getMyReviewIds());
    const params = new URLSearchParams();
    params.set("courseId", id);
    fetch(`/api/reviews?${params}`).then((r) => r.json()).then(setReviews);
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString("zh-CN", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  if (!course) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-gray-500">加载中...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow-sm">
        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link href="/" className="text-gray-500 hover:text-gray-700">
              ← 返回
            </Link>
            <span className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded">
              {course.type.name}
            </span>
          </div>
          <div></div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-6">
        <div className="bg-white rounded-lg p-6 shadow-sm mb-6">
          <h1 className="text-2xl font-bold text-gray-900">{course.name}</h1>
          {course.description && (
            <p className="text-gray-600 mt-2">{course.description}</p>
          )}
          <div className="mt-4 flex items-center gap-4">
            <span className="text-sm text-gray-500">
              {reviews.length} 条评价
            </span>
            <button
              onClick={() => setShowForm(!showForm)}
              className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 text-sm"
            >
              {showForm ? "取消" : "写评价"}
            </button>
          </div>
        </div>

        {showForm && (
          <div className="bg-white rounded-lg p-4 shadow-sm mb-6">
            <h2 className="font-semibold mb-3">发表评价</h2>
            <div className="space-y-3">
              <textarea
                value={formContent}
                onChange={(e) => setFormContent(e.target.value)}
                placeholder="分享你对这门课程的看法..."
                className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                rows={4}
              />
              <TeacherInput
                teachers={teachers}
                selectedTeacher={formTeacher}
                onSelect={setFormTeacher}
                onAddNew={addNewTeacher}
              />
              <div>
                <div className="flex items-center justify-between mb-2">
                  <p className="text-sm text-gray-600">标签（最多{MAX_TAGS}个）</p>
                  <span className="text-xs text-gray-400">{formSelectedTags.length}/{MAX_TAGS}</span>
                </div>
                <div className="flex flex-wrap gap-2 mb-2">
                  {formSelectedTags.map((tag) => (
                    <span
                      key={tag.id}
                      className="inline-flex items-center gap-1 px-2 py-1 bg-blue-500 text-white rounded text-sm"
                    >
                      #{tag.name}
                      <button
                        onClick={() => removeTag(tag.id, formSelectedTags, setFormSelectedTags)}
                        className="hover:text-blue-200"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
                {formSelectedTags.length < MAX_TAGS && (
                  <input
                    type="text"
                    value={formTagInput}
                    onChange={(e) => handleTagInput(e.target.value, setFormTagInput, formSelectedTags, setFormSelectedTags)}
                    placeholder="输入#标签名后按空格添加..."
                    className="w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                )}
                <div className="flex flex-wrap gap-1 mt-2">
                  <span className="text-xs text-gray-400 mr-1">快捷选择：</span>
                  {hotTags.slice(0, 6).map((tag) => (
                    <button
                      key={tag.id}
                      onClick={() => toggleExistingTag(tag, formSelectedTags, setFormSelectedTags)}
                      className={`px-2 py-0.5 rounded text-xs transition-colors ${
                        formSelectedTags.find((t) => t.id === tag.id)
                          ? "bg-blue-500 text-white"
                          : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                      }`}
                    >
                      #{tag.name}
                    </button>
                  ))}
                </div>
              </div>
              <button
                onClick={submitReview}
                className="w-full px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600"
              >
                提交评价
              </button>
            </div>
          </div>
        )}

        {hotTags.length > 0 && (
          <div className="bg-white rounded-lg p-4 shadow-sm mb-6">
            <div className="flex items-center justify-between mb-2">
              <h2 className="font-semibold">按标签筛选</h2>
              {selectedTagFilter && (
                <button
                  onClick={() => setSelectedTagFilter("")}
                  className="text-sm text-gray-500 hover:text-gray-700"
                >
                  清除筛选
                </button>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              {hotTags.map((tag) => (
                <button
                  key={tag.id}
                  onClick={() => setSelectedTagFilter(selectedTagFilter === tag.id ? "" : tag.id)}
                  className={`px-2 py-1 rounded text-sm transition-colors ${
                    selectedTagFilter === tag.id
                      ? "bg-blue-500 text-white"
                      : "bg-blue-100 text-blue-700 hover:bg-blue-200"
                  }`}
                >
                  #{tag.name}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="bg-white rounded-lg p-4 shadow-sm mb-6">
          <div className="flex items-center gap-2">
            <span className="text-sm text-gray-500">排序：</span>
            <button
              onClick={() => setSortBy("recent")}
              className={`px-3 py-1 rounded text-sm ${sortBy === "recent" ? "bg-blue-500 text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"}`}
            >
              按时间
            </button>
            <button
              onClick={() => setSortBy("likes")}
              className={`px-3 py-1 rounded text-sm ${sortBy === "likes" ? "bg-blue-500 text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"}`}
            >
              按点赞
            </button>
          </div>
        </div>

        <div className="space-y-4">
          {reviews.length === 0 ? (
            <div className="bg-white rounded-lg p-6 shadow-sm text-center text-gray-500">
              暂无评价，成为第一个评价者吧！
            </div>
          ) : (
            reviews.map((review) => (
              <div key={review.id} className="bg-white rounded-lg p-4 shadow-sm">
                {editingReview?.id === review.id ? (
                  <div className="space-y-3">
                    <textarea
                      value={editContent}
                      onChange={(e) => setEditContent(e.target.value)}
                      className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      rows={3}
                    />
                    <TeacherInput
                      teachers={teachers}
                      selectedTeacher={editTeacher}
                      onSelect={setEditTeacher}
                      onAddNew={addNewTeacher}
                    />
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <p className="text-sm text-gray-600">标签（最多{MAX_TAGS}个）</p>
                        <span className="text-xs text-gray-400">{editSelectedTags.length}/{MAX_TAGS}</span>
                      </div>
                      <div className="flex flex-wrap gap-2 mb-2">
                        {editSelectedTags.map((tag) => (
                          <span
                            key={tag.id}
                            className="inline-flex items-center gap-1 px-2 py-1 bg-blue-500 text-white rounded text-sm"
                          >
                            #{tag.name}
                            <button
                              onClick={() => removeTag(tag.id, editSelectedTags, setEditSelectedTags)}
                              className="hover:text-blue-200"
                            >
                              ×
                            </button>
                          </span>
                        ))}
                      </div>
                      {editSelectedTags.length < MAX_TAGS && (
                        <input
                          type="text"
                          value={editTagInput}
                          onChange={(e) => handleTagInput(e.target.value, setEditTagInput, editSelectedTags, setEditSelectedTags)}
                          placeholder="输入#标签名后按空格添加..."
                          className="w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      )}
                      <div className="flex flex-wrap gap-1 mt-2">
                        <span className="text-xs text-gray-400 mr-1">快捷选择：</span>
                        {hotTags.slice(0, 6).map((tag) => (
                          <button
                            key={tag.id}
                            onClick={() => toggleExistingTag(tag, editSelectedTags, setEditSelectedTags)}
                            className={`px-2 py-0.5 rounded text-xs transition-colors ${
                              editSelectedTags.find((t) => t.id === tag.id)
                                ? "bg-blue-500 text-white"
                                : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                            }`}
                          >
                            #{tag.name}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={saveEdit}
                        className="px-3 py-1 bg-blue-500 text-white rounded text-sm hover:bg-blue-600"
                      >
                        保存
                      </button>
                      <button
                        onClick={() => setEditingReview(null)}
                        className="px-3 py-1 bg-gray-200 text-gray-700 rounded text-sm hover:bg-gray-300"
                      >
                        取消
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="flex items-start justify-between">
                      <div className="text-sm text-gray-500">
                        {review.teacher && (
                          <span className="font-medium text-gray-700">
                            {review.teacher.name}
                          </span>
                        )}
                        <span className="ml-2">{formatDate(review.createdAt)}</span>
                        {myReviewIds.includes(review.id) && (
                          <span className="ml-2 text-xs bg-green-100 text-green-700 px-1.5 py-0.5 rounded">
                            我的
                          </span>
                        )}
                      </div>
                      {myReviewIds.includes(review.id) && (
                        <div className="flex gap-2">
                          <button
                            onClick={() => startEdit(review)}
                            className="text-blue-500 hover:text-blue-700 text-sm"
                          >
                            编辑
                          </button>
                          <button
                            onClick={() => deleteReview(review.id)}
                            className="text-red-500 hover:text-red-700 text-sm"
                          >
                            删除
                          </button>
                        </div>
                      )}
                    </div>
                    <p className="text-gray-800 mt-2 whitespace-pre-wrap">{review.content}</p>
                    <div className="flex items-center justify-between mt-3">
                      <div className="flex flex-wrap gap-2">
                        {review.tags.map((tag) => (
                          <span
                            key={tag.id}
                            className="px-2 py-1 bg-blue-100 text-blue-700 rounded text-xs"
                          >
                            #{tag.name}
                          </span>
                        ))}
                      </div>
                      <button
                        onClick={() => toggleLike(review.id)}
                        className={`flex items-center gap-1 px-3 py-1 rounded-full text-sm transition-colors ${
                          likedReviews.has(review.id)
                            ? "bg-red-100 text-red-600"
                            : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                        }`}
                      >
                        <svg className="w-4 h-4" fill={likedReviews.has(review.id) ? "currentColor" : "none"} stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                        </svg>
                        {review.likeCount}
                      </button>
                    </div>
                  </>
                )}
              </div>
            ))
          )}
        </div>
      </main>
    </div>
  );
}
