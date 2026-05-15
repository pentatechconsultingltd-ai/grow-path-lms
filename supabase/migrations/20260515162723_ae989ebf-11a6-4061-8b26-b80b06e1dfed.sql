
CREATE TABLE public.news_posts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tag TEXT NOT NULL DEFAULT 'NEWS',
  title TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  excerpt TEXT,
  content TEXT,
  cover_image_url TEXT,
  sort_order INTEGER NOT NULL DEFAULT 1,
  is_published BOOLEAN NOT NULL DEFAULT true,
  published_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.news_posts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can view published news"
  ON public.news_posts FOR SELECT
  USING (is_published = true);

CREATE POLICY "Admins can view all news"
  ON public.news_posts FOR SELECT
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can insert news"
  ON public.news_posts FOR INSERT
  TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can update news"
  ON public.news_posts FOR UPDATE
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can delete news"
  ON public.news_posts FOR DELETE
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

CREATE TRIGGER update_news_posts_updated_at
  BEFORE UPDATE ON public.news_posts
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE INDEX idx_news_posts_published ON public.news_posts(is_published, sort_order);

INSERT INTO public.news_posts (tag, title, slug, excerpt, content, sort_order) VALUES
('PRESS', 'PentaTech raises seed round to expand LMS across East Africa', 'pentatech-seed-round-east-africa',
 'The funding accelerates rollout of multi-tenant deployments to universities and corporates.',
 'PentaTech has announced the close of its seed round, with funding earmarked to accelerate the rollout of its multi-tenant learning platform across East African universities, NGOs, and corporates.

The investment will fuel hiring across product and customer success, and expand on-the-ground partnerships with institutions adopting GrowPath. "Our mission is to make world-class learning infrastructure available to every team in the region," said the company''s leadership.

Customers can expect faster onboarding, deeper localization, and new modules tailored to public-sector training programs in the months ahead.', 1),
('PRODUCT', 'Live Classes 2.0 — recordings, attendance & WhatsApp reminders', 'live-classes-2-0',
 'Hosts can now run weekly cohorts with auto-generated calendar invites and recordings.',
 'Live Classes 2.0 is here. Hosts can now schedule recurring weekly cohorts with one click, and learners receive auto-generated calendar invites along with WhatsApp reminders 24 hours and 1 hour before each session.

Every session is recorded and indexed alongside the course curriculum, so absent learners never fall behind. Attendance is tracked automatically and surfaces inside the instructor and admin dashboards.

The update is rolling out to all paid tiers this week — no action required.', 2),
('STORY', 'How a 5,000-seat corporate cut compliance time by 60%', 'corporate-compliance-case-study',
 'A look at how seat licensing and compliance countdowns transformed their workflow.',
 'When a 5,000-seat corporate customer migrated their compliance program to GrowPath, the L&D team was spending weeks each quarter chasing certifications. Today, that same workflow takes a few hours.

The shift came from three product capabilities working together: seat licensing that automatically assigns mandatory courses, compliance countdowns that nudge learners before deadlines, and manager dashboards that surface at-risk teams in a single view.

The result: a 60% reduction in administrative time, higher completion rates, and audit-ready reports generated on demand.', 3);
