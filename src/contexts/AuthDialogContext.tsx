import { createContext, useCallback, useContext, useState, ReactNode } from "react";

export type AuthDialogMode = "login" | "signup";

interface AuthDialogState {
  open: boolean;
  mode: AuthDialogMode;
  openAuthDialog: (mode?: AuthDialogMode) => void;
  closeAuthDialog: () => void;
  setMode: (mode: AuthDialogMode) => void;
}

const AuthDialogContext = createContext<AuthDialogState | undefined>(undefined);

export const AuthDialogProvider = ({ children }: { children: ReactNode }) => {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<AuthDialogMode>("login");

  const openAuthDialog = useCallback((m: AuthDialogMode = "login") => {
    setMode(m);
    setOpen(true);
  }, []);
  const closeAuthDialog = useCallback(() => setOpen(false), []);

  return (
    <AuthDialogContext.Provider value={{ open, mode, openAuthDialog, closeAuthDialog, setMode }}>
      {children}
    </AuthDialogContext.Provider>
  );
};

export const useAuthDialog = () => {
  const ctx = useContext(AuthDialogContext);
  if (!ctx) throw new Error("useAuthDialog must be used within AuthDialogProvider");
  return ctx;
};
