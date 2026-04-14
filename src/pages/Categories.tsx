import { Link } from "react-router-dom";
import { categories } from "@/data/mockData";

const Categories = () => (
  <div className="py-8 md:py-12">
    <div className="container">
      <h1 className="text-2xl font-bold md:text-3xl">Course Categories</h1>
      <p className="mt-1 text-sm text-muted-foreground mb-8">
        Explore courses by topic
      </p>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
        {categories.map((cat) => (
          <Link
            key={cat.id}
            to={`/courses?category=${cat.id}`}
            className="flex flex-col items-center gap-3 rounded-xl border bg-card p-8 text-center transition-all hover:shadow-lg hover:border-primary/30"
          >
            <span className="text-4xl">{cat.icon}</span>
            <h3 className="font-semibold">{cat.name}</h3>
            <p className="text-sm text-muted-foreground">{cat.courseCount} courses</p>
          </Link>
        ))}
      </div>
    </div>
  </div>
);

export default Categories;
