import { useEffect } from "react";
import { Navigate } from "react-router-dom";
import { useAuthDialog } from "@/contexts/AuthDialogContext";

/**
 * `/signup` no longer renders its own page — it auto-opens the global
 * AuthDialog (signup tab) over the home page so signup feels like a
 * lightweight pop-in instead of a full page route.
 */
const Signup = () => {
  const { openAuthDialog } = useAuthDialog();
  useEffect(() => {
    openAuthDialog("signup");
  }, [openAuthDialog]);
  return <Navigate to="/" replace />;
};

export default Signup;
