export interface Course {
  id: string;
  title: string;
  description: string;
  instructor: string;
  category: string;
  thumbnail: string;
  price: number;
  rating: number;
  students: number;
  lessons: number;
  duration: string;
  level: "Beginner" | "Intermediate" | "Advanced";
  featured?: boolean;
}

export interface Category {
  id: string;
  name: string;
  icon: string;
  courseCount: number;
}

export const categories: Category[] = [
  { id: "dev", name: "Development", icon: "💻", courseCount: 48 },
  { id: "design", name: "Design", icon: "🎨", courseCount: 32 },
  { id: "business", name: "Business", icon: "📊", courseCount: 27 },
  { id: "data", name: "Data Science", icon: "📈", courseCount: 21 },
  { id: "marketing", name: "Marketing", icon: "📣", courseCount: 18 },
  { id: "health", name: "Health", icon: "🏥", courseCount: 15 },
  { id: "language", name: "Languages", icon: "🌍", courseCount: 24 },
  { id: "finance", name: "Finance", icon: "💰", courseCount: 19 },
];

export const courses: Course[] = [
  {
    id: "1",
    title: "Complete Web Development Bootcamp",
    description: "Learn HTML, CSS, JavaScript, React, Node.js and more. Build real-world projects from scratch.",
    instructor: "Sarah Kimani",
    category: "Development",
    thumbnail: "",
    price: 2500,
    rating: 4.8,
    students: 12450,
    lessons: 48,
    duration: "32h",
    level: "Beginner",
    featured: true,
  },
  {
    id: "2",
    title: "UI/UX Design Masterclass",
    description: "Master user interface and experience design with Figma, prototyping, and design thinking.",
    instructor: "James Ochieng",
    category: "Design",
    thumbnail: "",
    price: 1800,
    rating: 4.7,
    students: 8320,
    lessons: 36,
    duration: "24h",
    level: "Intermediate",
    featured: true,
  },
  {
    id: "3",
    title: "Data Science with Python",
    description: "From Python basics to machine learning. Pandas, NumPy, Scikit-learn and real datasets.",
    instructor: "Amina Hassan",
    category: "Data Science",
    thumbnail: "",
    price: 3200,
    rating: 4.9,
    students: 6780,
    lessons: 52,
    duration: "40h",
    level: "Intermediate",
    featured: true,
  },
  {
    id: "4",
    title: "Digital Marketing Fundamentals",
    description: "SEO, social media marketing, email campaigns, and analytics for growing your business.",
    instructor: "Peter Mwangi",
    category: "Marketing",
    thumbnail: "",
    price: 1500,
    rating: 4.5,
    students: 9840,
    lessons: 28,
    duration: "18h",
    level: "Beginner",
  },
  {
    id: "5",
    title: "Financial Literacy & Investing",
    description: "Personal finance, budgeting, stock market basics, and building wealth for the long term.",
    instructor: "Grace Wanjiku",
    category: "Finance",
    thumbnail: "",
    price: 1200,
    rating: 4.6,
    students: 5420,
    lessons: 22,
    duration: "14h",
    level: "Beginner",
  },
  {
    id: "6",
    title: "Advanced React & TypeScript",
    description: "Build production-grade apps with React hooks, TypeScript patterns, testing, and deployment.",
    instructor: "David Njoroge",
    category: "Development",
    thumbnail: "",
    price: 2800,
    rating: 4.8,
    students: 4200,
    lessons: 42,
    duration: "28h",
    level: "Advanced",
  },
];

export const studentProgress = [
  { courseId: "1", courseName: "Complete Web Development Bootcamp", progress: 65, lastAccessed: "2 hours ago" },
  { courseId: "3", courseName: "Data Science with Python", progress: 30, lastAccessed: "1 day ago" },
  { courseId: "5", courseName: "Financial Literacy & Investing", progress: 88, lastAccessed: "3 hours ago" },
];
