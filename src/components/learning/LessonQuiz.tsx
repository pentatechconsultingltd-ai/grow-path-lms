import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { CheckCircle, XCircle, Trophy } from "@/components/icons";

interface Question {
  id: string;
  question_text: string;
  options: string[];
  correct_answer_index: number;
  position: number;
  question_type?: string;
  explanation?: string | null;
}

interface Quiz {
  id: string;
  title: string;
  passing_score: number;
  questions: Question[];
}

const LessonQuiz = ({ lessonId }: { lessonId: string }) => {
  const { user } = useAuth();
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submitted, setSubmitted] = useState(false);
  const [score, setScore] = useState(0);
  const [passed, setPassed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [previousAttempt, setPreviousAttempt] = useState<{ score: number; passed: boolean } | null>(null);

  useEffect(() => {
    const fetch = async () => {
      const { data: quizData } = await supabase
        .from("quizzes")
        .select("id, title, passing_score")
        .eq("lesson_id", lessonId)
        .maybeSingle();

      if (!quizData) { setLoading(false); return; }

      const { data: questionsData } = await supabase
        .from("quiz_questions")
        .select("*")
        .eq("quiz_id", quizData.id)
        .order("position");

      const questions = (questionsData || []).map((q: any) => ({
        ...q,
        options: Array.isArray(q.options) ? q.options : [],
      }));

      setQuiz({ ...quizData, questions });

      // Check previous attempt
      if (user) {
        const { data: attempt } = await supabase
          .from("quiz_attempts")
          .select("score, passed")
          .eq("quiz_id", quizData.id)
          .eq("user_id", user.id)
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle();
        if (attempt) setPreviousAttempt(attempt);
      }

      setLoading(false);
    };
    fetch();
  }, [lessonId, user]);

  const handleSubmit = async () => {
    if (!quiz || !user) return;
    let correct = 0;
    quiz.questions.forEach((q) => {
      if (answers[q.id] === q.correct_answer_index) correct++;
    });
    const pct = quiz.questions.length > 0 ? Math.round((correct / quiz.questions.length) * 100) : 0;
    const didPass = pct >= quiz.passing_score;

    setScore(pct);
    setPassed(didPass);
    setSubmitted(true);

    await supabase.from("quiz_attempts").insert({
      quiz_id: quiz.id,
      user_id: user.id,
      score: pct,
      passed: didPass,
      answers: answers as any,
    });
  };

  const handleRetry = () => {
    setAnswers({});
    setSubmitted(false);
    setScore(0);
    setPassed(false);
  };

  if (loading) return <div className="py-4 text-center text-sm text-muted-foreground">Loading quiz...</div>;
  if (!quiz) return null;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold flex items-center gap-2">
          <Trophy className="h-4 w-4 text-warning" /> {quiz.title}
        </h3>
        <span className="text-xs text-muted-foreground">Pass: {quiz.passing_score}%</span>
      </div>

      {previousAttempt && !submitted && (
        <div className={`text-xs px-3 py-2 rounded-md ${previousAttempt.passed ? "bg-success/10 text-success" : "bg-destructive/10 text-destructive"}`}>
          Previous attempt: {previousAttempt.score}%, {previousAttempt.passed ? "Passed ✓" : "Not passed"}
        </div>
      )}

      {submitted ? (
        <Card className="p-6 text-center space-y-3">
          {passed ? (
            <CheckCircle className="h-12 w-12 text-success mx-auto" />
          ) : (
            <XCircle className="h-12 w-12 text-destructive mx-auto" />
          )}
          <p className="text-2xl font-bold">{score}%</p>
          <p className={`text-sm font-medium ${passed ? "text-success" : "text-destructive"}`}>
            {passed ? "Congratulations! You passed!" : "Not quite. Try again!"}
          </p>

          {/* Show answers */}
          <div className="text-left space-y-3 mt-4">
            {quiz.questions.map((q, i) => {
              const userAns = answers[q.id];
              const isCorrect = userAns === q.correct_answer_index;
              return (
                <div key={q.id} className="text-sm">
                  <p className="font-medium mb-1">{i + 1}. {q.question_text}</p>
                  <div className="space-y-1">
                    {q.options.map((opt, oi) => (
                      <div key={oi} className={`px-2 py-1 rounded text-xs ${
                        oi === q.correct_answer_index ? "bg-success/10 text-success font-medium" :
                        oi === userAns && !isCorrect ? "bg-destructive/10 text-destructive" : "text-muted-foreground"
                      }`}>
                        {String.fromCharCode(65 + oi)}. {opt}
                        {oi === q.correct_answer_index && " ✓"}
                        {oi === userAns && !isCorrect && " ✗"}
                      </div>
                    ))}
                  </div>
                  {q.explanation && (
                    <p className="text-xs text-muted-foreground italic mt-1">{q.explanation}</p>
                  )}
                </div>
              );
            })}
          </div>

          <Button size="sm" variant="outline" onClick={handleRetry} className="mt-2">Retry Quiz</Button>
        </Card>
      ) : (
        <>
          {quiz.questions.map((q, i) => (
            <div key={q.id} className="space-y-2">
              <p className="text-sm font-medium">{i + 1}. {q.question_text}</p>
              <div className="space-y-1">
                {q.options.map((opt, oi) => (
                  <button
                    key={oi}
                    onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: oi }))}
                    className={`w-full text-left text-sm px-3 py-2 rounded-md border transition-colors ${
                      answers[q.id] === oi
                        ? "border-primary bg-primary/10 text-primary font-medium"
                        : "border-border hover:bg-muted"
                    }`}
                  >
                    {String.fromCharCode(65 + oi)}. {opt}
                  </button>
                ))}
              </div>
            </div>
          ))}
          <Button
            onClick={handleSubmit}
            disabled={Object.keys(answers).length < quiz.questions.length}
            className="w-full"
          >
            Submit Answers
          </Button>
        </>
      )}
    </div>
  );
};

export default LessonQuiz;
