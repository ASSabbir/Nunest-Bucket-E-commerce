import { cn } from "@/lib/format";
import { sanitizeHtml, toHtml } from "@/lib/sanitize";

/** Shows description text written in the admin rich text editor (cleaned first). */
export function RichText({ html, className }: { html: string; className?: string }) {
  return <div className={cn("rich", className)} dangerouslySetInnerHTML={{ __html: sanitizeHtml(toHtml(html)) }} />;
}
