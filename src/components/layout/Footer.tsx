import { Link } from "react-router-dom";
import { GraduationCap } from "lucide-react";

const Footer = () => (
  <footer className="border-t bg-card mt-auto">
    <div className="container py-8 md:py-12">
      <div className="grid gap-8 sm:grid-cols-2 md:grid-cols-4">
        <div>
          <Link to="/" className="flex items-center gap-2 font-bold text-lg mb-3">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg gradient-primary">
              <GraduationCap className="h-4 w-4 text-primary-foreground" />
            </div>
            <span>LearnHub</span>
          </Link>
          <p className="text-sm text-muted-foreground">
            Quality education accessible to everyone, everywhere.
          </p>
        </div>
        <div>
          <h4 className="mb-3 text-sm font-semibold">Platform</h4>
          <div className="flex flex-col gap-2 text-sm text-muted-foreground">
            <Link to="/courses" className="hover:text-foreground transition-colors">Browse Courses</Link>
            <Link to="/categories" className="hover:text-foreground transition-colors">Categories</Link>
            <Link to="/about" className="hover:text-foreground transition-colors">About Us</Link>
          </div>
        </div>
        <div>
          <h4 className="mb-3 text-sm font-semibold">For Instructors</h4>
          <div className="flex flex-col gap-2 text-sm text-muted-foreground">
            <Link to="/signup" className="hover:text-foreground transition-colors">Become an Instructor</Link>
            <Link to="/instructor/dashboard" className="hover:text-foreground transition-colors">Instructor Dashboard</Link>
          </div>
        </div>
        <div>
          <h4 className="mb-3 text-sm font-semibold">Support</h4>
          <div className="flex flex-col gap-2 text-sm text-muted-foreground">
            <span>help@learnhub.com</span>
            <span>FAQ</span>
            <span>Privacy Policy</span>
          </div>
        </div>
      </div>
      <div className="mt-8 border-t pt-6 text-center text-xs text-muted-foreground">
        © 2026 LearnHub. All rights reserved.
      </div>
    </div>
  </footer>
);

export default Footer;
