
-- Allow instructors to delete their own quiz questions
CREATE POLICY "Instructors can delete questions"
ON public.quiz_questions
FOR DELETE
USING (
  EXISTS (
    SELECT 1
    FROM quizzes q
    JOIN lessons l ON l.id = q.lesson_id
    JOIN modules m ON m.id = l.module_id
    JOIN courses c ON c.id = m.course_id
    WHERE q.id = quiz_questions.quiz_id AND c.instructor_id = auth.uid()
  )
);

-- Allow instructors to delete their own quizzes
CREATE POLICY "Instructors can delete quizzes"
ON public.quizzes
FOR DELETE
USING (
  EXISTS (
    SELECT 1
    FROM lessons l
    JOIN modules m ON m.id = l.module_id
    JOIN courses c ON c.id = m.course_id
    WHERE l.id = quizzes.lesson_id AND c.instructor_id = auth.uid()
  )
);
