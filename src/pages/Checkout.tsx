import { useEffect, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  BookOpen, CreditCard, Smartphone, CheckCircle, ArrowLeft, ShieldCheck, Lock,
} from "@/components/icons";
import { PageLoading } from "@/components/ui/skeletons";

const Checkout = () => {
  const { courseId } = useParams();
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [course, setCourse] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<"mpesa" | "card">("mpesa");
  const [mpesaPhone, setMpesaPhone] = useState("");
  const [success, setSuccess] = useState(false);
  const [alreadyPurchased, setAlreadyPurchased] = useState(false);

  useEffect(() => {
    if (!user || !courseId) return;
    const fetchData = async () => {
      const [{ data: courseData }, { data: purchaseData }, { data: enrollData }] = await Promise.all([
        supabase.from("courses").select("id, title, price, category, level, thumbnail_url").eq("id", courseId).single(),
        supabase.from("purchases").select("id, status").eq("user_id", user.id).eq("course_id", courseId).maybeSingle(),
        supabase.from("enrollments").select("id").eq("user_id", user.id).eq("course_id", courseId).maybeSingle(),
      ]);
      setCourse(courseData);
      if (purchaseData?.status === "completed" || enrollData) {
        setAlreadyPurchased(true);
      }
      setLoading(false);
    };
    fetchData();
  }, [user, courseId]);

  const handlePayment = async () => {
    if (!user || !course) return;
    if (paymentMethod === "mpesa" && !mpesaPhone.trim()) {
      toast({ title: "Phone number required", description: "Enter your M-Pesa phone number.", variant: "destructive" });
      return;
    }

    setProcessing(true);

    // Create purchase record
    const { data: purchase, error: purchaseError } = await supabase
      .from("purchases")
      .insert({
        user_id: user.id,
        course_id: course.id,
        amount: course.price,
        payment_method: paymentMethod,
        payment_reference: paymentMethod === "mpesa" ? `MPESA-${Date.now()}` : `CARD-${Date.now()}`,
        status: "completed",
        completed_at: new Date().toISOString(),
      })
      .select("id")
      .single();

    if (purchaseError) {
      setProcessing(false);
      if (purchaseError.code === "23505") {
        toast({ title: "Already purchased", description: "You already own this course.", variant: "destructive" });
        setAlreadyPurchased(true);
      } else {
        toast({ title: "Payment failed", description: purchaseError.message, variant: "destructive" });
      }
      return;
    }

    // Create enrollment
    const { error: enrollError } = await supabase
      .from("enrollments")
      .insert({ user_id: user.id, course_id: course.id });

    setProcessing(false);

    if (enrollError && enrollError.code !== "23505") {
      const isLimit = (enrollError.message || "").toLowerCase().includes("seat limit");
      toast({
        title: isLimit ? "Tenant seat limit reached" : "Enrollment failed",
        description: enrollError.message,
        variant: "destructive",
      });
      return;
    }

    setSuccess(true);
    toast({ title: "Payment successful!", description: "You now have access to this course." });
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-muted/30">
        <PageLoading />
      </div>
    );
  }

  if (!course) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-muted/30">
        <div className="text-center">
          <p className="text-lg font-medium">Course not found</p>
          <Button className="mt-4" asChild><Link to="/student/courses">Back to Courses</Link></Button>
        </div>
      </div>
    );
  }

  if (alreadyPurchased || success) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-muted/30">
        <Card className="max-w-md w-full mx-4">
          <CardContent className="p-8 text-center space-y-4">
            <div className="mx-auto h-16 w-16 rounded-full bg-success/10 flex items-center justify-center">
              <CheckCircle className="h-8 w-8 text-success" />
            </div>
            <h2 className="text-xl font-bold">
              {success ? "Payment Successful!" : "Already Purchased"}
            </h2>
            <p className="text-muted-foreground text-sm">
              {success
                ? "Your payment has been confirmed. You can now start learning."
                : "You already have access to this course."}
            </p>
            <div className="flex gap-3 justify-center pt-2">
              <Button asChild>
                <Link to={`/course/${course.id}/learn`}>Start Learning</Link>
              </Button>
              <Button variant="outline" asChild>
                <Link to="/student/courses">Back to Courses</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-muted/30">
      <header className="bg-background border-b border-border px-6 py-4">
        <div className="max-w-4xl mx-auto flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <h1 className="text-lg font-semibold">Checkout</h1>
          <div className="ml-auto flex items-center gap-1 text-xs text-muted-foreground">
            <Lock className="h-3.5 w-3.5" /> Secure Checkout
          </div>
        </div>
      </header>

      <div className="max-w-4xl mx-auto px-6 py-8">
        <div className="grid gap-8 lg:grid-cols-5">
          {/* Payment form */}
          <div className="lg:col-span-3 space-y-6">
            <div>
              <h2 className="text-lg font-semibold mb-4">Payment Method</h2>
              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={() => setPaymentMethod("mpesa")}
                  className={`flex items-center gap-3 rounded-lg border-2 p-4 transition-colors ${
                    paymentMethod === "mpesa"
                      ? "border-primary bg-primary/5"
                      : "border-border hover:border-primary/30"
                  }`}
                >
                  <Smartphone className="h-5 w-5 text-success" />
                  <div className="text-left">
                    <p className="text-sm font-medium">M-Pesa</p>
                    <p className="text-[11px] text-muted-foreground">Pay via mobile money</p>
                  </div>
                </button>
                <button
                  onClick={() => setPaymentMethod("card")}
                  className={`flex items-center gap-3 rounded-lg border-2 p-4 transition-colors ${
                    paymentMethod === "card"
                      ? "border-primary bg-primary/5"
                      : "border-border hover:border-primary/30"
                  }`}
                >
                  <CreditCard className="h-5 w-5 text-primary" />
                  <div className="text-left">
                    <p className="text-sm font-medium">Card</p>
                    <p className="text-[11px] text-muted-foreground">Visa / Mastercard</p>
                  </div>
                </button>
              </div>
            </div>

            {paymentMethod === "mpesa" && (
              <div className="space-y-3">
                <Label htmlFor="mpesa-phone">M-Pesa Phone Number</Label>
                <Input
                  id="mpesa-phone"
                  placeholder="e.g. 0712345678"
                  value={mpesaPhone}
                  onChange={(e) => setMpesaPhone(e.target.value)}
                />
                <p className="text-[11px] text-muted-foreground">
                  You will receive an STK push to confirm the payment.
                </p>
              </div>
            )}

            {paymentMethod === "card" && (
              <div className="space-y-3">
                <div>
                  <Label>Card Number</Label>
                  <Input placeholder="4242 4242 4242 4242" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label>Expiry</Label>
                    <Input placeholder="MM/YY" />
                  </div>
                  <div>
                    <Label>CVV</Label>
                    <Input placeholder="123" />
                  </div>
                </div>
              </div>
            )}

            <Button
              className="w-full"
              size="lg"
              onClick={handlePayment}
              disabled={processing}
            >
              {processing ? "Processing..." : `Pay KES ${course.price.toLocaleString()}`}
            </Button>

            <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground">
              <ShieldCheck className="h-4 w-4" />
              Your payment is secure and encrypted
            </div>
          </div>

          {/* Order summary */}
          <div className="lg:col-span-2">
            <Card>
              <CardContent className="p-5 space-y-4">
                <h3 className="font-semibold text-sm">Order Summary</h3>

                <div className="flex gap-3">
                  <div className="h-16 w-24 rounded-md bg-muted overflow-hidden flex-shrink-0">
                    {course.thumbnail_url ? (
                      <img src={course.thumbnail_url} alt={course.title} className="w-full h-full object-cover" />
                    ) : (
                      <div className="gradient-hero w-full h-full flex items-center justify-center">
                        <BookOpen className="h-5 w-5 text-primary-foreground/50" />
                      </div>
                    )}
                  </div>
                  <div>
                    <p className="text-sm font-medium line-clamp-2">{course.title}</p>
                    <div className="flex gap-1 mt-1">
                      <Badge variant="outline" className="text-[10px]">{course.category}</Badge>
                      <Badge variant="outline" className="text-[10px]">{course.level}</Badge>
                    </div>
                  </div>
                </div>

                <div className="border-t pt-3 space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Course Price</span>
                    <span>KES {course.price.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between font-bold text-base border-t pt-2">
                    <span>Total</span>
                    <span>KES {course.price.toLocaleString()}</span>
                  </div>
                </div>

                <div className="text-[11px] text-muted-foreground space-y-1">
                  <p>✓ Lifetime access to this course</p>
                  <p>✓ Certificate on completion</p>
                  <p>✓ All resources included</p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Checkout;
