import { useState } from "react";
import { Link } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import { categories } from "@/data/mockData";
import { cn } from "@/lib/utils";

interface SubCategory {
  name: string;
  topics: string[];
}

// Curated subcategories + popular topics per category
const SUBCATEGORIES: Record<string, SubCategory[]> = {
  Development: [
    { name: "Web Development", topics: ["JavaScript", "React", "Node.js", "TypeScript", "Next.js", "HTML & CSS", "Vue", "Angular"] },
    { name: "Mobile Development", topics: ["React Native", "Flutter", "Swift", "Kotlin", "iOS", "Android"] },
    { name: "Programming Languages", topics: ["Python", "Java", "C++", "Go", "Rust", "Ruby"] },
    { name: "Game Development", topics: ["Unity", "Unreal Engine", "Godot", "C#"] },
    { name: "Software Testing", topics: ["Selenium", "Cypress", "Jest", "QA Automation"] },
  ],
  Design: [
    { name: "Graphic Design", topics: ["Adobe Photoshop", "Illustrator", "InDesign", "Logo Design", "Branding"] },
    { name: "UI/UX Design", topics: ["Figma", "Adobe XD", "Sketch", "Prototyping", "Design Systems", "User Research"] },
    { name: "3D & Animation", topics: ["Blender", "Maya", "Cinema 4D", "Motion Graphics"] },
    { name: "Web Design", topics: ["Responsive Design", "Webflow", "Tailwind CSS"] },
  ],
  Business: [
    { name: "Entrepreneurship", topics: ["Business Plan", "Startups", "Fundraising", "MVP"] },
    { name: "Management", topics: ["Leadership", "Project Management", "Agile", "Scrum", "PMP"] },
    { name: "Strategy", topics: ["Business Strategy", "Operations", "Consulting"] },
    { name: "Sales", topics: ["B2B Sales", "Negotiation", "CRM", "Salesforce"] },
  ],
  "Data Science": [
    { name: "Machine Learning", topics: ["Deep Learning", "TensorFlow", "PyTorch", "NLP", "Computer Vision"] },
    { name: "Data Analysis", topics: ["Pandas", "NumPy", "Excel", "Power BI", "Tableau"] },
    { name: "Big Data", topics: ["Spark", "Hadoop", "Kafka"] },
    { name: "AI", topics: ["ChatGPT", "LLMs", "Generative AI", "Prompt Engineering"] },
  ],
  Marketing: [
    { name: "Digital Marketing", topics: ["SEO", "Google Ads", "Facebook Ads", "Content Marketing"] },
    { name: "Social Media", topics: ["Instagram", "TikTok", "LinkedIn", "Twitter"] },
    { name: "Email Marketing", topics: ["Mailchimp", "Newsletters", "Automation"] },
    { name: "Branding", topics: ["Brand Strategy", "Storytelling"] },
  ],
  Health: [
    { name: "Fitness", topics: ["Yoga", "Strength Training", "Pilates", "Running"] },
    { name: "Nutrition", topics: ["Meal Planning", "Vegan Cooking", "Sports Nutrition"] },
    { name: "Mental Health", topics: ["Mindfulness", "Meditation", "Stress Management"] },
  ],
  Languages: [
    { name: "English", topics: ["Business English", "IELTS", "TOEFL", "Pronunciation"] },
    { name: "Spanish", topics: ["Beginner Spanish", "Conversational Spanish"] },
    { name: "French", topics: ["DELF", "Conversational French"] },
    { name: "Other", topics: ["Mandarin", "German", "Japanese", "Arabic", "Swahili"] },
  ],
  Finance: [
    { name: "Accounting & Bookkeeping", topics: ["QuickBooks", "Xero", "Bookkeeping Basics"] },
    { name: "Investing & Trading", topics: ["Stocks", "Forex", "Crypto", "Options"] },
    { name: "Personal Finance", topics: ["Budgeting", "Saving", "Retirement Planning"] },
    { name: "Compliance", topics: ["AML", "Fraud Analytics", "SOX", "ERM"] },
  ],
};

interface Props {
  active?: string;
  onSelect?: (category: string) => void;
}

const CategoriesNavbar = ({ active, onSelect }: Props) => {
  const [open, setOpen] = useState<string | null>(null);
  const [activeSub, setActiveSub] = useState<number>(0);

  return (
    <div className="border-y bg-card">
      <div className="container">
        <div className="relative flex items-center gap-1 overflow-x-auto">
          {categories.map((cat) => {
            const subs = SUBCATEGORIES[cat.name] || [];
            const isOpen = open === cat.name;
            const isActive = active === cat.name;
            return (
              <div
                key={cat.id}
                className="relative"
                onMouseEnter={() => {
                  setOpen(cat.name);
                  setActiveSub(0);
                }}
                onMouseLeave={() => setOpen(null)}
              >
                <button
                  type="button"
                  onClick={() => onSelect?.(isActive ? "all" : cat.name)}
                  className={cn(
                    "flex items-center gap-2 whitespace-nowrap px-4 py-3 text-sm font-medium transition-colors border-b-2",
                    isActive || isOpen
                      ? "text-primary border-primary"
                      : "text-foreground border-transparent hover:text-primary",
                  )}
                >
                  <span>{cat.icon}</span>
                  <span>{cat.name}</span>
                </button>

                {isOpen && subs.length > 0 && (
                  <div
                    className="absolute left-0 top-full z-50 hidden md:flex bg-popover text-popover-foreground border rounded-md shadow-xl min-w-[640px]"
                  >
                    {/* Subcategories list */}
                    <div className="w-60 border-r py-2">
                      {subs.map((sub, idx) => (
                        <button
                          key={sub.name}
                          onMouseEnter={() => setActiveSub(idx)}
                          onClick={() => {
                            onSelect?.(cat.name);
                            setOpen(null);
                          }}
                          className={cn(
                            "flex w-full items-center justify-between gap-2 px-4 py-2 text-left text-sm transition-colors",
                            activeSub === idx
                              ? "bg-accent text-accent-foreground"
                              : "hover:bg-accent/50",
                          )}
                        >
                          <span>{sub.name}</span>
                          <ChevronRight className="h-4 w-4 text-muted-foreground" />
                        </button>
                      ))}
                    </div>

                    {/* Popular topics */}
                    <div className="flex-1 p-4">
                      <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        Popular topics
                      </p>
                      <div className="flex flex-col gap-2">
                        {(subs[activeSub]?.topics || []).map((topic) => (
                          <Link
                            key={topic}
                            to={`/courses?q=${encodeURIComponent(topic)}&category=${encodeURIComponent(cat.name)}`}
                            onClick={() => setOpen(null)}
                            className="rounded-sm px-2 py-1 text-sm text-foreground hover:bg-accent hover:text-primary"
                          >
                            {topic}
                          </Link>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default CategoriesNavbar;
