import { useState } from "react";
import { Share2, Link as LinkIcon, Twitter, Facebook, Linkedin, MessageCircle, Check } from "@/components/icons";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useToast } from "@/hooks/use-toast";

interface Props {
  title: string;
  className?: string;
}

const ShareCourse = ({ title, className }: Props) => {
  const { toast } = useToast();
  const [copied, setCopied] = useState(false);
  const url = typeof window !== "undefined" ? window.location.href : "";
  const text = `Check out this course: ${title}`;

  const open = (u: string) => window.open(u, "_blank", "noopener,noreferrer");

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      toast({ title: "Link copied", description: "Course link copied to clipboard." });
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast({ title: "Couldn't copy", variant: "destructive" });
    }
  };

  const nativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title, text, url });
      } catch {}
    } else {
      copy();
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className={`border-white/40 bg-white/10 text-white backdrop-blur hover:bg-white/20 hover:text-white ${className || ""}`}
        >
          <Share2 className="mr-2 h-4 w-4" /> Share
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-52">
        <DropdownMenuItem onClick={copy}>
          {copied ? <Check className="mr-2 h-4 w-4 text-success" /> : <LinkIcon className="mr-2 h-4 w-4" />}
          {copied ? "Copied!" : "Copy link"}
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() =>
            open(`https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`)
          }
        >
          <MessageCircle className="mr-2 h-4 w-4" /> WhatsApp
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() =>
            open(
              `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`
            )
          }
        >
          <Twitter className="mr-2 h-4 w-4" /> Twitter / X
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() =>
            open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`)
          }
        >
          <Facebook className="mr-2 h-4 w-4" /> Facebook
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() =>
            open(
              `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`
            )
          }
        >
          <Linkedin className="mr-2 h-4 w-4" /> LinkedIn
        </DropdownMenuItem>
        <DropdownMenuItem onClick={nativeShare}>
          <Share2 className="mr-2 h-4 w-4" /> More…
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

export default ShareCourse;
