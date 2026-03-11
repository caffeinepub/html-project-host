import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useNavigate, useSearch } from "@tanstack/react-router";
import { ArrowLeft, Loader2, Save, Upload } from "lucide-react";
import { motion } from "motion/react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useInternetIdentity } from "../hooks/useInternetIdentity";
import {
  useCreateProject,
  useGetProject,
  useGetProjectHtml,
  useUpdateProjectHtml,
  useUpdateProjectTitle,
} from "../hooks/useQueries";

export default function UploadPage() {
  const navigate = useNavigate();
  const search = useSearch({ strict: false }) as { edit?: string };
  const editId = search?.edit;
  const { identity } = useInternetIdentity();

  const [title, setTitle] = useState("");
  const [html, setHtml] = useState("");
  const [initialized, setInitialized] = useState(false);

  const { data: existingProject } = useGetProject(editId ?? "");
  const { data: existingHtml } = useGetProjectHtml(editId ?? "");

  const createProject = useCreateProject();
  const updateHtml = useUpdateProjectHtml();
  const updateTitle = useUpdateProjectTitle();

  useEffect(() => {
    if (
      editId &&
      existingProject &&
      existingHtml !== undefined &&
      !initialized
    ) {
      setTitle(existingProject.title);
      setHtml(existingHtml ?? "");
      setInitialized(true);
    }
  }, [editId, existingProject, existingHtml, initialized]);

  const isEditing = !!editId;
  const isPending =
    createProject.isPending || updateHtml.isPending || updateTitle.isPending;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!identity) {
      toast.error("Please connect first");
      return;
    }
    if (!title.trim()) {
      toast.error("Title is required");
      return;
    }
    if (!html.trim()) {
      toast.error("HTML content is required");
      return;
    }

    try {
      if (isEditing && editId) {
        await Promise.all([
          updateHtml.mutateAsync({ projectId: editId, htmlContent: html }),
          updateTitle.mutateAsync({ projectId: editId, title }),
        ]);
        toast.success("Project updated!");
        navigate({ to: `/view/${editId}` });
      } else {
        const projectId = await createProject.mutateAsync({
          title,
          htmlContent: html,
        });
        toast.success("Project created!");
        navigate({ to: `/view/${projectId}` });
      }
    } catch {
      toast.error(isEditing ? "Failed to update" : "Failed to create project");
    }
  };

  const sampleHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>My Project</title>
  <style>
    body { font-family: sans-serif; padding: 2rem; background: #0f0f0f; color: #e0e0e0; }
    h1 { color: #4ade80; }
    button { background: #4ade80; color: #000; border: none; padding: .5rem 1rem; cursor: pointer; }
  </style>
</head>
<body>
  <h1>Hello from caffeineAPI!</h1>
  <p>Counter: <span id="count">0</span></p>
  <button onclick="increment()">+1</button>
  <script>
    async function increment() {
      const prev = await window.caffeineAPI.getData('counter') || '0';
      const next = String(parseInt(prev) + 1);
      await window.caffeineAPI.setData('counter', next);
      document.getElementById('count').textContent = next;
    }
    window.caffeineAPI.getData('counter').then(v => {
      document.getElementById('count').textContent = v || '0';
    });
  <\/script>
</body>
</html>`;

  return (
    <main className="container mx-auto px-4 py-6 max-w-3xl">
      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
      >
        <div className="flex items-center gap-3 mb-6">
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            onClick={() => navigate({ to: "/" })}
            data-ocid="upload.secondary_button"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
          </Button>
          <div>
            <h1 className="font-mono text-lg font-bold">
              {isEditing ? "edit project" : "new project"}
            </h1>
            <p className="font-mono text-xs text-muted-foreground">
              {isEditing ? `editing: ${editId}` : "paste your single-file html"}
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label
              htmlFor="title"
              className="font-mono text-xs text-muted-foreground"
            >
              project title
            </Label>
            <Input
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="my-awesome-app"
              className="font-mono text-sm"
              data-ocid="upload.input"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label
                htmlFor="html"
                className="font-mono text-xs text-muted-foreground"
              >
                html content
              </Label>
              {!isEditing && !html && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-6 text-[10px] font-mono text-muted-foreground"
                  onClick={() => setHtml(sampleHtml)}
                  data-ocid="upload.secondary_button"
                >
                  load caffeineAPI example
                </Button>
              )}
            </div>
            <Textarea
              id="html"
              value={html}
              onChange={(e) => setHtml(e.target.value)}
              placeholder={"<!DOCTYPE html>\n<html>\n  ...\n</html>"}
              className="code-editor min-h-[420px] bg-card"
              spellCheck={false}
              data-ocid="upload.textarea"
            />
          </div>

          <div className="flex items-center gap-2 pt-1">
            <Button
              type="submit"
              disabled={isPending}
              className="font-mono text-xs gap-1.5"
              data-ocid="upload.submit_button"
            >
              {isPending ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : isEditing ? (
                <Save className="h-3 w-3" />
              ) : (
                <Upload className="h-3 w-3" />
              )}
              {isPending
                ? isEditing
                  ? "updating..."
                  : "creating..."
                : isEditing
                  ? "save changes"
                  : "upload project"}
            </Button>
            <Button
              type="button"
              variant="ghost"
              className="font-mono text-xs"
              onClick={() => navigate({ to: "/" })}
              data-ocid="upload.cancel_button"
            >
              cancel
            </Button>
          </div>
        </form>

        <div className="mt-6 border border-border/50 bg-muted/20 p-4">
          <p className="font-mono text-[10px] text-muted-foreground leading-relaxed">
            <span className="text-primary">{"// caffeineAPI"}</span> — use{" "}
            <code className="text-foreground">
              window.caffeineAPI.getData(key)
            </code>
            , <code className="text-foreground">setData(key, value)</code>,{" "}
            <code className="text-foreground">subscribe(key, cb)</code>,{" "}
            <code className="text-foreground">getProjectId()</code>, and{" "}
            <code className="text-foreground">getUserId()</code> inside your
            uploaded html to interact with the backend in real time.
          </p>
        </div>
      </motion.div>
    </main>
  );
}
