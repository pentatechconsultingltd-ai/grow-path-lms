/**
 * Icon facade, replaces lucide-react with Phosphor Icons under the same names.
 * Unmapped names fall back to Lucide so the codebase compiles without per-file edits.
 *
 * Standard sizes (use defaultProps via wrappers): nav 18, card 20, header 24.
 * Components default to size 18 with regular weight; pass `size` / `className` to override.
 */
import * as Ph from "@phosphor-icons/react";
import type { IconProps } from "@phosphor-icons/react";
import * as Lu from "lucide-react";
import type { LucideProps } from "lucide-react";
import * as React from "react";

type AnyProps = (IconProps & LucideProps) & { className?: string };

const wrap = (Cmp: React.ComponentType<any>, isPhosphor: boolean) =>
  React.forwardRef<SVGSVGElement, AnyProps>((props, ref) => {
    const { size = 18, weight = "regular", strokeWidth = 1.75, ...rest } = props as any;
    if (isPhosphor) {
      return <Cmp ref={ref} size={size} weight={weight} {...rest} />;
    }
    return <Cmp ref={ref} size={size} strokeWidth={strokeWidth} {...rest} />;
  });

const P = (name: keyof typeof Ph) => wrap(Ph[name] as any, true);
const L = (name: keyof typeof Lu) => wrap(Lu[name] as any, false);

/* Mapped to Phosphor */
export const ArrowLeft = P("ArrowLeft");
export const ArrowRight = P("ArrowRight");
export const ArrowRightLeft = P("ArrowsLeftRight");
export const ArrowUp = P("ArrowUp");
export const ArrowUpRight = P("ArrowUpRight");
export const AlarmClock = P("Alarm");
export const AlertCircle = P("WarningCircle");
export const AlertTriangle = P("Warning");
export const Activity = L("Activity");
export const Archive = P("Archive");
export const Award = P("Trophy");
export const Ban = P("Prohibit");
export const BarChart3 = P("ChartBar");
export const Bell = P("Bell");
export const BellRing = P("BellRinging");
export const Bold = P("TextB");
export const BookOpen = P("BookOpen");
export const BookPlus = P("BookBookmark");
export const Bookmark = P("Bookmark");
export const BookmarkCheck = P("BookmarkSimple");
export const Briefcase = P("Briefcase");
export const Building2 = P("Buildings");
export const Calendar = P("Calendar");
export const CalendarDays = P("CalendarBlank");
export const CalendarIcon = P("Calendar");
export const CalendarList = P("CalendarCheck");
export const CalendarPlus = P("CalendarPlus");
export const Check = P("Check");
export const CheckCircle = P("CheckCircle");
export const CheckCircle2 = P("CheckCircle");
export const ChevronDown = P("CaretDown");
export const ChevronLeft = P("CaretLeft");
export const ChevronRight = P("CaretRight");
export const ChevronUp = P("CaretUp");
export const Circle = P("Circle");
export const Clock = P("Clock");
export const Compass = P("Compass");
export const Copy = P("Copy");
export const CreditCard = P("CreditCard");
export const DollarSign = P("CurrencyDollar");
export const Dot = P("Dot");
export const Download = P("DownloadSimple");
export const ExternalLink = P("ArrowSquareOut");
export const Eye = P("Eye");
export const EyeOff = P("EyeSlash");
export const Facebook = P("FacebookLogo");
export const FileDown = P("FileArrowDown");
export const FileSpreadsheet = P("FileXls");
export const FileText = P("FileText");
export const File = P("File");
export const Flame = P("Flame");
export const Gauge = P("Gauge");
export const Github = P("GithubLogo");
export const Globe = P("Globe");
export const GraduationCap = P("GraduationCap");
export const GripVertical = P("DotsSixVertical");
export const Handshake = P("Handshake");
export const Heading2 = P("TextHTwo");
export const Heart = P("Heart");
export const HelpCircle = P("Question");
export const Home = P("House");
export const Image = P("Image");
export const Info = P("Info");
export const Italic = P("TextItalic");
export const KeyRound = P("Key");
export const Layers = P("Stack");
export const LayoutDashboard = P("SquaresFour");
export const LayoutGrid = P("GridFour");
export const Library = P("Books");
export const Link = P("Link");
export const Link2 = P("LinkSimple");
export const Linkedin = P("LinkedinLogo");
export const List = P("List");
export const ListOrdered = P("ListNumbers");
export const Loader2 = P("CircleNotch");
export const Lock = P("Lock");
export const LogOut = P("SignOut");
export const Mail = P("EnvelopeSimple");
export const Menu = P("List");
export const MessageCircle = P("ChatCircle");
export const MessageSquare = P("ChatText");
export const Monitor = P("Monitor");
export const Moon = P("Moon");
export const MoreHorizontal = P("DotsThree");
export const MoreVertical = P("DotsThreeVertical");
export const Newspaper = P("Newspaper");
export const PanelLeft = P("SidebarSimple");
export const Pause = P("Pause");
export const Pencil = P("PencilSimple");
export const Phone = P("Phone");
export const Play = P("Play");
export const PlayCircle = P("PlayCircle");
export const Plus = P("Plus");
export const Quote = P("Quotes");
export const Redo = P("ArrowClockwise");
export const RefreshCw = P("ArrowsClockwise");
export const Reply = P("ArrowBendUpLeft");
export const RotateCw = P("ArrowClockwise");
export const Save = P("FloppyDisk");
export const Search = P("MagnifyingGlass");
export const Send = P("PaperPlaneTilt");
export const Settings = P("Gear");
export const Share2 = P("ShareNetwork");
export const Shield = P("Shield");
export const ShieldCheck = P("ShieldCheck");
export const ShieldOff = P("ShieldSlash");
export const ShoppingCart = P("ShoppingCart");
export const Sparkles = P("Sparkle");
export const Star = P("Star");
export const Sun = P("Sun");
export const ToggleRight = P("ToggleRight");
export const TrendingUp = P("TrendUp");
export const Trash2 = P("Trash");
export const Trophy = P("Trophy");
export const Twitter = P("XLogo");
export const Undo = P("ArrowCounterClockwise");
export const Upload = P("UploadSimple");
export const User = P("User");
export const UserCheck = P("UserCheck");
export const UserPlus = P("UserPlus");
export const UserX = P("UserMinus");
export const Users = P("Users");
export const UsersRound = P("UsersThree");
export const Video = P("VideoCamera");
export const X = P("X");
export const XCircle = P("XCircle");

/* Lucide fallbacks (rare or unmapped) */
export const PlusCircle = L("PlusCircle");
export const Clipboard = L("Clipboard");
export const ClipboardList = L("ClipboardList");
export const ClipboardCheck = L("ClipboardCheck");
export const Tag = L("Tag");
export const HeartHandshake = L("HeartHandshake");
export const FileCheck = L("FileCheck");
export const UserCircle = L("UserCircle");
export const CheckCheck = L("CheckCheck");
export const Wallet = L("Wallet");
export const Ticket = L("Ticket");
export const ShoppingBag = L("ShoppingBag");
export const Filter = L("Filter");
export const Smartphone = L("Smartphone");
export const Target = L("Target");
export const Zap = L("Zap");
export const SkipForward = L("SkipForward");
export const Hand = L("Hand");
export const ImagePlus = L("ImagePlus");
export const Edit2 = L("Edit2");
export const Headphones = L("Headphones");
export const ArrowDownRight = L("ArrowDownRight");
export const MailX = L("MailX");
export const ArrowDownToLine = L("ArrowDownToLine");
export const Camera = L("Camera");
export const Megaphone = P("Megaphone");
