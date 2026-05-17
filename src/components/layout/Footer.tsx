import { useState } from "react";
import { Link } from "react-router-dom";
import { GraduationCap, Phone, EnvelopeSimple } from "@phosphor-icons/react";
import InstructorApplicationDialog from "@/components/instructor/InstructorApplicationDialog";

const Footer = () => {
  const [applyOpen, setApplyOpen] = useState(false);
  return (
  <footer className="mt-auto bg-[#080D0B]">
    <div className="mx-auto max-w-[1120px] px-6 py-16 md:py-20">
      <div className="grid gap-10 sm:grid-cols-2 md:grid-cols-4">
        <div>
          <Link to="/" className="mb-5 flex items-center gap-2.5 text-[#F9FAFB]">
            <div className="flex h-8 w-8 items-center justify-center rounded-md bg-[#00C896]">
              <GraduationCap weight="bold" className="h-4 w-4 text-[#080D0B]" />
            </div>
            <span className="text-base font-semibold">LearnHub</span>
          </Link>
          <p className="mb-5 text-sm leading-7 text-[#9CA3AF]">
            Quality education accessible to everyone, everywhere across Africa.
          </p>
          <div className="space-y-2 text-sm text-[#9CA3AF]">
            <div className="flex items-center gap-2">
              <Phone weight="regular" className="h-4 w-4 text-[#00C896]" />
              <span>+254 700 000 112</span>
            </div>
            <div className="flex items-center gap-2">
              <EnvelopeSimple weight="regular" className="h-4 w-4 text-[#00C896]" />
              <span>info@learnhub.com</span>
            </div>
          </div>
        </div>

        <div>
          <h4 className="mb-5 text-sm font-semibold text-[#F9FAFB]">Quick Links</h4>
          <div className="flex flex-col gap-3 text-sm text-[#9CA3AF]">
            <Link to="/courses" className="transition-colors hover:text-[#F9FAFB]">Browse Courses</Link>
            <Link to="/categories" className="transition-colors hover:text-[#F9FAFB]">Categories</Link>
            <Link to="/business/institutions" className="transition-colors hover:text-[#F9FAFB]">For Business</Link>
            <Link to="/news" className="transition-colors hover:text-[#F9FAFB]">News</Link>
          </div>
        </div>

        <div>
          <h4 className="mb-5 text-sm font-semibold text-[#F9FAFB]">For Instructors</h4>
          <div className="flex flex-col gap-3 text-sm text-[#9CA3AF]">
            <button type="button" onClick={() => setApplyOpen(true)} className="text-left transition-colors hover:text-[#F9FAFB]">Become an Instructor</button>
            <Link to="/instructor/dashboard" className="transition-colors hover:text-[#F9FAFB]">Instructor Dashboard</Link>
          </div>
        </div>

        <div>
          <h4 className="mb-5 text-sm font-semibold text-[#F9FAFB]">Newsletter</h4>
          <p className="mb-4 text-sm leading-7 text-[#9CA3AF]">
            Sign up to get the latest updates.
          </p>
          <form className="flex gap-2" onSubmit={(e) => e.preventDefault()}>
            <input
              type="email"
              placeholder="you@email.com"
              className="flex-1 rounded-md border border-[#1E2E28] bg-[#111C18] px-3 py-2.5 text-sm text-[#F9FAFB] placeholder:text-[#6B7280] focus:border-[#00C896] focus:outline-none"
            />
            <button
              type="submit"
              className="rounded-md bg-[#00C896] px-4 py-2.5 text-sm font-semibold text-[#080D0B] transition-colors hover:bg-[#00B085]"
            >
              Join
            </button>
          </form>
        </div>
      </div>

      <div className="mt-12 flex flex-col items-center justify-between gap-3 border-t border-[#1E2E28] pt-6 text-xs text-[#9CA3AF] md:flex-row">
        <span>© 2026 LearnHub. All rights reserved.</span>
        <div className="flex gap-6">
          <Link to="#" className="hover:text-[#F9FAFB]">Terms</Link>
          <Link to="#" className="hover:text-[#F9FAFB]">Privacy</Link>
        </div>
      </div>
    </div>
    <InstructorApplicationDialog open={applyOpen} onOpenChange={setApplyOpen} />
  </footer>
  );
};

export default Footer;
