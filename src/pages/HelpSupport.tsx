import { useState } from "react";
import StudentSidebar from "@/components/student/StudentSidebar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import {
  Accordion, AccordionContent, AccordionItem, AccordionTrigger,
} from "@/components/ui/accordion";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { HelpCircle, Mail, BookOpen, MessageSquare, ExternalLink } from "@/components/icons";
import SupportChat from "@/components/support/SupportChat";

const FAQS = [
  {
    q: "How do I enroll in a course?",
    a: "Browse the catalog, open a course, and click 'Enroll'. Free courses unlock instantly; paid courses go through checkout first.",
  },
  {
    q: "How do I track my learning progress?",
    a: "Open 'My Courses' in the sidebar. Each course card shows your completion percentage, last accessed lesson, and time spent.",
  },
  {
    q: "When do I receive my certificate?",
    a: "Certificates are issued automatically once you complete 100% of a course's lessons and pass any required quizzes. Find them under Dashboard → Certificates.",
  },
  {
    q: "Can I download lessons for offline viewing?",
    a: "Offline downloads aren't supported yet, but lessons stream smoothly on mobile data and resume from where you left off.",
  },
  {
    q: "How do I reset my password?",
    a: "Sign out, click 'Forgot password' on the login screen, and follow the email link. You can also change it any time from Profile → Settings.",
  },
  {
    q: "Who do I contact for billing issues?",
    a: "Email support@cloudproject.click with your invoice number and we'll respond within one business day.",
  },
];

const HelpSupport = () => {
  const { toast } = useToast();
  const [form, setForm] = useState({ subject: "", message: "" });
  const [sending, setSending] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.subject.trim() || !form.message.trim()) return;
    setSending(true);
    const mailto = `mailto:support@cloudproject.click?subject=${encodeURIComponent(
      form.subject,
    )}&body=${encodeURIComponent(form.message)}`;
    window.location.href = mailto;
    setTimeout(() => {
      setSending(false);
      toast({ title: "Opening your email client", description: "Your message is ready to send." });
    }, 400);
  };

  return (
    <div className="flex min-h-screen bg-muted/30">
      <StudentSidebar />
      <main className="flex-1 overflow-y-auto p-4 lg:p-8">
        <div className="mx-auto max-w-5xl space-y-8">
          <header className="space-y-2">
            <div className="flex items-center gap-2 text-primary">
              <HelpCircle className="h-5 w-5" />
              <span className="text-xs font-semibold uppercase tracking-widest">Support</span>
            </div>
            <h1 className="text-3xl font-bold text-foreground">Help & Support</h1>
            <p className="text-muted-foreground">
              Find quick answers, reach our team, or browse the documentation.
            </p>
          </header>

          {/* Quick options */}
          <div className="grid gap-4 md:grid-cols-3">
            <Card>
              <CardHeader className="space-y-2">
                <Mail className="h-5 w-5 text-primary" />
                <CardTitle className="text-base">Email Support</CardTitle>
                <CardDescription>Replies within 1 business day.</CardDescription>
              </CardHeader>
              <CardContent>
                <Button asChild variant="outline" size="sm" className="w-full">
                  <a href="mailto:support@cloudproject.click">support@cloudproject.click</a>
                </Button>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="space-y-2">
                <BookOpen className="h-5 w-5 text-primary" />
                <CardTitle className="text-base">Documentation</CardTitle>
                <CardDescription>Guides, tutorials, and FAQs.</CardDescription>
              </CardHeader>
              <CardContent>
                <Button asChild variant="outline" size="sm" className="w-full">
                  <a href="/news" rel="noreferrer">
                    Browse guides <ExternalLink className="ml-1 h-3 w-3" />
                  </a>
                </Button>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="space-y-2">
                <MessageSquare className="h-5 w-5 text-primary" />
                <CardTitle className="text-base">Live Chat</CardTitle>
                <CardDescription>Get instant answers from our assistant.</CardDescription>
              </CardHeader>
              <CardContent>
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full"
                  onClick={() => document.getElementById("live-chat")?.scrollIntoView({ behavior: "smooth" })}
                >
                  Start chat
                </Button>
              </CardContent>
            </Card>
          </div>

          {/* Live chat */}
          <div id="live-chat" className="scroll-mt-8">
            <SupportChat />
          </div>

          {/* FAQ */}
          <Card>
            <CardHeader>
              <CardTitle>Frequently asked questions</CardTitle>
              <CardDescription>Quick answers to the most common queries.</CardDescription>
            </CardHeader>
            <CardContent>
              <Accordion type="single" collapsible className="w-full">
                {FAQS.map((f, i) => (
                  <AccordionItem key={i} value={`item-${i}`}>
                    <AccordionTrigger className="text-left">{f.q}</AccordionTrigger>
                    <AccordionContent className="text-muted-foreground">{f.a}</AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </CardContent>
          </Card>

          {/* Contact form */}
          <Card>
            <CardHeader>
              <CardTitle>Contact support</CardTitle>
              <CardDescription>Send us a message and we'll get back to you shortly.</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="subject">Subject</Label>
                  <Input
                    id="subject"
                    placeholder="What do you need help with?"
                    value={form.subject}
                    onChange={(e) => setForm({ ...form, subject: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="message">Message</Label>
                  <Textarea
                    id="message"
                    rows={6}
                    placeholder="Describe your issue or question in detail..."
                    value={form.message}
                    onChange={(e) => setForm({ ...form, message: e.target.value })}
                  />
                </div>
                <Button type="submit" disabled={sending}>
                  {sending ? "Opening..." : "Send message"}
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
};

export default HelpSupport;
