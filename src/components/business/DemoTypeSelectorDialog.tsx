import { Buildings, GraduationCap, Handshake, User } from "@phosphor-icons/react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { DemoUserType } from "@/lib/demoRequests";

interface DemoTypeSelectorDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSelect: (type: DemoUserType) => void;
}

const OPTIONS: {
  type: DemoUserType;
  label: string;
  description: string;
  Icon: typeof Buildings;
  iconClass: string;
}[] = [
  {
    type: "corporate",
    label: "Corporate",
    description: "Staff training and compliance",
    Icon: Buildings,
    iconClass: "text-amber-600 bg-amber-100",
  },
  {
    type: "institution",
    label: "Institution",
    description: "University, college or TVET",
    Icon: GraduationCap,
    iconClass: "text-blue-600 bg-blue-100",
  },
  {
    type: "ngo",
    label: "NGO",
    description: "Community and impact programmes",
    Icon: Handshake,
    iconClass: "text-emerald-600 bg-emerald-100",
  },
  {
    type: "individual",
    label: "Individual",
    description: "Self-paced personal learning",
    Icon: User,
    iconClass: "text-purple-600 bg-purple-100",
  },
];

export default function DemoTypeSelectorDialog({
  open,
  onOpenChange,
  onSelect,
}: DemoTypeSelectorDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="text-2xl">What best describes you?</DialogTitle>
        </DialogHeader>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {OPTIONS.map(({ type, label, description, Icon, iconClass }) => (
            <button
              key={type}
              type="button"
              onClick={() => onSelect(type)}
              className="group flex items-start gap-3 rounded-lg border border-border bg-card p-4 text-left transition-all hover:border-primary hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-md ${iconClass}`}>
                <Icon weight="bold" className="h-5 w-5" />
              </div>
              <div className="flex flex-col">
                <span className="text-sm font-semibold text-foreground">{label}</span>
                <span className="text-xs text-muted-foreground">{description}</span>
              </div>
            </button>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
