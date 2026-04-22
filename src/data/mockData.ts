import webDevBootcampThumb from "@/assets/web-development-bootcamp.png";
import uiUxDesignThumb from "@/assets/ui-ux-design-masterclass.png";
import dataSciencePythonThumb from "@/assets/data-science-python.png";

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
  likes?: number;
  hasCertificate?: boolean;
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
    thumbnail: webDevBootcampThumb,
    price: 2500,
    rating: 4.8,
    students: 12450,
    lessons: 48,
    duration: "32h",
    level: "Beginner",
    featured: true,
    likes: 10052,
    hasCertificate: true,
  },
  {
    id: "2",
    title: "UI/UX Design Masterclass",
    description: "Master user interface and experience design with Figma, prototyping, and design thinking.",
    instructor: "James Ochieng",
    category: "Design",
    thumbnail: uiUxDesignThumb,
    price: 1800,
    rating: 4.7,
    students: 8320,
    lessons: 36,
    duration: "24h",
    level: "Intermediate",
    featured: true,
    likes: 3310,
    hasCertificate: true,
  },
  {
    id: "3",
    title: "Data Science with Python",
    description: "From Python basics to machine learning. Pandas, NumPy, Scikit-learn and real datasets.",
    instructor: "Amina Hassan",
    category: "Data Science",
    thumbnail: dataSciencePythonThumb,
    price: 3200,
    rating: 4.9,
    students: 6780,
    lessons: 52,
    duration: "40h",
    level: "Intermediate",
    featured: true,
    likes: 2139,
    hasCertificate: true,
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
    likes: 1004,
    hasCertificate: true,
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
    likes: 1473,
    hasCertificate: true,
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
    likes: 5174,
    hasCertificate: true,
  },
  {
    id: "7",
    title: "Introduction to Cloud Computing",
    description: "Understand AWS, Azure, and GCP fundamentals. Deploy your first cloud application.",
    instructor: "Brian Otieno",
    category: "Development",
    thumbnail: "",
    price: 2200,
    rating: 4.6,
    students: 3850,
    lessons: 30,
    duration: "20h",
    level: "Beginner",
    likes: 3628,
    hasCertificate: true,
  },
  {
    id: "8",
    title: "Business Strategy & Management",
    description: "Learn strategic planning, leadership, and organizational management for modern businesses.",
    instructor: "Lucy Akinyi",
    category: "Business",
    thumbnail: "",
    price: 1900,
    rating: 4.4,
    students: 7200,
    lessons: 25,
    duration: "16h",
    level: "Intermediate",
    likes: 3093,
    hasCertificate: true,
  },
  {
    id: "9",
    title: "Mobile App Development with Flutter",
    description: "Build beautiful cross-platform mobile apps with Flutter and Dart from scratch.",
    instructor: "Kevin Mutua",
    category: "Development",
    thumbnail: "",
    price: 2600,
    rating: 4.7,
    students: 5100,
    lessons: 38,
    duration: "26h",
    level: "Intermediate",
    likes: 4210,
    hasCertificate: true,
  },
  {
    id: "10",
    title: "Graphic Design for Beginners",
    description: "Master Adobe Photoshop, Illustrator, and design principles for stunning visual content.",
    instructor: "Faith Njeri",
    category: "Design",
    thumbnail: "",
    price: 1400,
    rating: 4.5,
    students: 6300,
    lessons: 20,
    duration: "15h",
    level: "Beginner",
    likes: 2780,
    hasCertificate: true,
  },
  {
    id: "11",
    title: "Cybersecurity Essentials",
    description: "Protect systems and networks. Learn ethical hacking, encryption, and security best practices.",
    instructor: "Samuel Wekesa",
    category: "Development",
    thumbnail: "",
    price: 3000,
    rating: 4.8,
    students: 3400,
    lessons: 35,
    duration: "22h",
    level: "Advanced",
    likes: 1890,
    hasCertificate: true,
  },
  {
    id: "12",
    title: "Public Health & Community Wellness",
    description: "Explore public health principles, disease prevention, and community health strategies.",
    instructor: "Dr. Mercy Wambui",
    category: "Health",
    thumbnail: "",
    price: 1600,
    rating: 4.3,
    students: 4800,
    lessons: 18,
    duration: "12h",
    level: "Beginner",
    likes: 1560,
    hasCertificate: true,
  },
];

export const studentProgress = [
  { courseId: "1", courseName: "Complete Web Development Bootcamp", progress: 65, lastAccessed: "2 hours ago" },
  { courseId: "3", courseName: "Data Science with Python", progress: 30, lastAccessed: "1 day ago" },
  { courseId: "5", courseName: "Financial Literacy & Investing", progress: 88, lastAccessed: "3 hours ago" },
];
