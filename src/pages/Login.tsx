import { useEffect } from "react";
import { Navigate } from "react-router-dom";
import { useAuthDialog } from "@/contexts/AuthDialogContext";

/**
 * `/login` no longer renders its own page — it auto-opens the global
 * AuthDialog (login tab) over the home page. This preserves all redirects
 * (e.g. ProtectedRoute → /login) while giving users a pop-in card.
 */
const Login = () => {
  const { openAuthDialog } = useAuthDialog();
  useEffect(() => {
    openAuthDialog("login");
  }, [openAuthDialog]);
  return <Navigate to="/" replace />;
};

export default Login;
