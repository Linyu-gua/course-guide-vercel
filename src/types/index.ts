export interface CourseType {
  id: string;
  name: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface Teacher {
  id: string;
  name: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface Course {
  id: string;
  name: string;
  description: string | null;
  typeId: string;
  type?: CourseType;
  reviews?: Review[];
  _count?: {
    reviews: number;
  };
  createdAt: Date;
  updatedAt: Date;
}

export interface Tag {
  id: string;
  name: string;
  count: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface Review {
  id: string;
  content: string;
  courseId: string;
  course?: Course;
  teacherId: string | null;
  teacher?: Teacher | null;
  tags?: Tag[];
  createdAt: Date;
  updatedAt: Date;
}

export interface ReviewWithTag extends Review {
  tags: Tag[];
}
