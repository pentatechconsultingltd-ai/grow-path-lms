import { Link } from "react-router-dom";
import { GraduationCap, Phone, Mail } from "@/components/icons";

const Footer = () => (
  <footer className="gradient-dark mt-auto">
    <div className="container py-10 md:py-14">
      <div className="grid gap-8 sm:grid-cols-2 md:grid-cols-4">
        <div>
          <Link to="/" className="flex items-center gap-2.5 font-bold text-lg text-primary-foreground mb-4">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent">
              <GraduationCap className="h-4 w-4 text-accent-foreground" />
            </div>
            <span>LearnHub</span>
          </Link>
          <p className="text-sm text-primary-foreground/60 mb-4">
            Quality education accessible to everyone, everywhere.
          </p>
          <div className="space-y-2 text-sm text-primary-foreground/70">
            <div className="flex items-center gap-2">
              <Phone className="h-4 w-4 text-accent" />
              <span>+254 700 000 112</span>
            </div>
            <div className="flex items-center gap-2">
              <Mail className="h-4 w-4 text-accent" />
              <span>info@learnhub.com</span>
            </div>
          </div>
        </div>
        <div>
          <h4 className="mb-4 text-sm font-semibold text-primary-foreground">Quick Links</h4>
          <div className="flex flex-col gap-2.5 text-sm text-primary-foreground/60">
            <Link to="/courses" className="hover:text-accent transition-colors">Browse Courses</Link>
            <Link to="/categories" className="hover:text-accent transition-colors">Categories</Link>
            <Link to="/about" className="hover:text-accent transition-colors">About Us</Link>
            <span className="cursor-default">FAQ</span>
          </div>
        </div>
        <div>
          <h4 className="mb-4 text-sm font-semibold text-primary-foreground">For Instructors</h4>
          <div className="flex flex-col gap-2.5 text-sm text-primary-foreground/60">
            <Link to="/signup" className="hover:text-accent transition-colors">Become an Instructor</Link>
            <Link to="/instructor/dashboard" className="hover:text-accent transition-colors">Instructor Dashboard</Link>
          </div>
        </div>
        <div>
          <h4 className="mb-4 text-sm font-semibold text-primary-foreground">Newsletter</h4>
          <p className="text-sm text-primary-foreground/60 mb-4">
            Sign up to get the latest updates.
          </p>
          <div className="flex">
            <input
              type="email"
              placeholder="Enter email"
              className="flex-1 rounded-l-lg border-0 bg-primary-foreground/10 px-3 py-2 text-sm text-primary-foreground placeholder:text-primary-foreground/40 focus:outline-none focus:ring-1 focus:ring-accent"
            />
            <button className="rounded-r-lg bg-accent px-4 py-2 text-accent-foreground hover:bg-accent/90 transition-colors">
              <Mail className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
      <div className="mt-10 border-t border-primary-foreground/10 pt-6 flex flex-col md:flex-row items-center justify-between gap-3 text-xs text-primary-foreground/50">
        <span>© 2026 LearnHub. All rights reserved.</span>
        <div className="flex gap-4">
          <span className="hover:text-primary-foreground/80 cursor-pointer">Terms & Conditions</span>
          <span className="hover:text-primary-foreground/80 cursor-pointer">Privacy Policy</span>
        </div>
      </div>
    </div>
  </footer>
);

export default Footer;
