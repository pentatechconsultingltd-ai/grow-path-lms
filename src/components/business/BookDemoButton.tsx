import { useState, ReactNode } from "react";
import { Button, ButtonProps } from "@/components/ui/button";
import BookDemoDialog from "./BookDemoDialog";
import type { DemoUserType } from "@/lib/demoRequests";

interface BookDemoButtonProps extends Omit<ButtonProps, "onClick" | "children"> {
  userType: DemoUserType;
  label?: string;
  accentClass?: string;
  children?: ReactNode;
}

export default function BookDemoButton({
  userType,
  label = "Book a Demo",
  accentClass,
  children,
  ...buttonProps
}: BookDemoButtonProps) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button {...buttonProps} onClick={() => setOpen(true)}>
        {children ?? label}
      </Button>
      <BookDemoDialog
        open={open}
        onOpenChange={setOpen}
        userType={userType}
        accentClass={accentClass}
      />
    </>
  );
}
