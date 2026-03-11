import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { useNavigate } from "@tanstack/react-router";
import {
  Check,
  Copy,
  ExternalLink,
  Pencil,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import type { ProjectInfo } from "../backend.d";
import { useInternetIdentity } from "../hooks/useInternetIdentity";
import { useDeleteProject } from "../hooks/useQueries";

interface ProjectCardProps {
  project: ProjectInfo;
  isAdmin: boolean;
  index: number;
}

export default function ProjectCard({
  project,
  isAdmin,
  index,
}: ProjectCardProps) {
  const navigate = useNavigate();
  const { identity } = useInternetIdentity();
  const deleteProject = useDeleteProject();
  const [copied, setCopied] = useState(false);

  const viewUrl = `${window.location.origin}/view/${project.id}`;
  const isOwner = identity?.getPrincipal().toString() === project.ownerId;
  const canEdit = isOwner || isAdmin;

  const handleCopyLink = async () => {
    await navigator.clipboard.writeText(viewUrl);
    setCopied(true);
    toast.success("Link copied!");
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDelete = async () => {
    try {
      await deleteProject.mutateAsync(project.id);
      toast.success("Project deleted");
    } catch {
      toast.error("Failed to delete project");
    }
  };

  const updatedAt = new Date(Number(project.updatedAt) / 1_000_000);
  const timeAgo = formatTimeAgo(updatedAt);

  return (
    <Card
      className="group relative border border-border bg-card hover:border-primary/40 transition-colors scanline-bg"
      data-ocid={`project.item.${index}`}
    >
      <CardHeader className="pb-2 pt-3 px-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="font-mono text-sm font-semibold truncate text-foreground">
                {project.title}
              </h3>
              {isAdmin &&
                project.ownerId !== identity?.getPrincipal().toString() && (
                  <Badge
                    variant="secondary"
                    className="text-[10px] font-mono gap-1 shrink-0"
                  >
                    <ShieldCheck className="h-2.5 w-2.5" />
                    admin
                  </Badge>
                )}
            </div>
            <p className="text-[11px] font-mono text-muted-foreground mt-0.5">
              updated {timeAgo}
            </p>
          </div>
        </div>
      </CardHeader>
      <CardContent className="px-4 pb-3">
        <div className="font-mono text-[10px] text-muted-foreground truncate border border-border/50 bg-muted/30 px-2 py-1 rounded-sm mb-3">
          /view/{project.id}
        </div>
        <div className="flex items-center gap-1.5 flex-wrap">
          <Button
            size="sm"
            variant="outline"
            className="h-7 text-xs font-mono gap-1"
            onClick={() => navigate({ to: `/view/${project.id}` })}
            data-ocid={`project.link.${index}`}
          >
            <ExternalLink className="h-3 w-3" />
            view
          </Button>
          <Button
            size="sm"
            variant="ghost"
            className="h-7 text-xs font-mono gap-1"
            onClick={handleCopyLink}
            data-ocid={`project.secondary_button.${index}`}
          >
            {copied ? (
              <Check className="h-3 w-3 text-primary" />
            ) : (
              <Copy className="h-3 w-3" />
            )}
            {copied ? "copied" : "copy link"}
          </Button>
          {canEdit && (
            <Button
              size="sm"
              variant="ghost"
              className="h-7 text-xs font-mono gap-1 ml-auto"
              onClick={() => navigate({ to: `/upload?edit=${project.id}` })}
              data-ocid={`project.edit_button.${index}`}
            >
              <Pencil className="h-3 w-3" />
              edit
            </Button>
          )}
          {canEdit && (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-7 text-xs font-mono gap-1 text-destructive hover:text-destructive"
                  data-ocid={`project.delete_button.${index}`}
                >
                  <Trash2 className="h-3 w-3" />
                  delete
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent data-ocid="project.dialog">
                <AlertDialogHeader>
                  <AlertDialogTitle className="font-mono">
                    delete project?
                  </AlertDialogTitle>
                  <AlertDialogDescription className="font-mono text-xs">
                    "{project.title}" will be permanently removed.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel
                    className="font-mono text-xs"
                    data-ocid="project.cancel_button"
                  >
                    cancel
                  </AlertDialogCancel>
                  <AlertDialogAction
                    className="font-mono text-xs bg-destructive hover:bg-destructive/90"
                    onClick={handleDelete}
                    data-ocid="project.confirm_button"
                  >
                    delete
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function formatTimeAgo(date: Date): string {
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffSec = Math.floor(diffMs / 1000);
  if (diffSec < 60) return "just now";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  return `${diffDay}d ago`;
}
