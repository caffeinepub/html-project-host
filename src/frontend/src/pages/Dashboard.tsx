import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useNavigate } from "@tanstack/react-router";
import { FolderOpen, LogIn, ShieldCheck, Upload } from "lucide-react";
import { motion } from "motion/react";
import ProjectCard from "../components/ProjectCard";
import { useInternetIdentity } from "../hooks/useInternetIdentity";
import {
  useIsAdmin,
  useListAllProjects,
  useListMyProjects,
} from "../hooks/useQueries";

const SKELETON_KEYS = ["sk1", "sk2", "sk3", "sk4", "sk5", "sk6"];

export default function Dashboard() {
  const { identity, login } = useInternetIdentity();
  const navigate = useNavigate();
  const isAuthenticated = !!identity;

  const { data: myProjects, isLoading: myLoading } = useListMyProjects();
  const { data: isAdmin } = useIsAdmin();
  const { data: allProjects, isLoading: allLoading } = useListAllProjects();

  if (!isAuthenticated) {
    return (
      <main className="container mx-auto px-4 py-20 flex flex-col items-center justify-center min-h-[70vh]">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="text-center max-w-md"
        >
          <div className="font-mono text-4xl font-bold text-primary mb-2">
            &gt; html.host
          </div>
          <p className="font-mono text-sm text-muted-foreground mb-1">
            {"// personal html project hosting"}
          </p>
          <p className="font-mono text-xs text-muted-foreground mb-8">
            {"// upload single-file html — get a live link instantly"}
          </p>
          <div className="border border-border bg-card p-6 scanline-bg">
            <p className="font-mono text-xs text-muted-foreground mb-4">
              connect your identity to get started
            </p>
            <Button
              onClick={() => login()}
              className="font-mono text-xs w-full gap-2"
              data-ocid="landing.primary_button"
            >
              <LogIn className="h-3.5 w-3.5" />
              connect &amp; start hosting
            </Button>
          </div>
          <div className="mt-8 grid grid-cols-3 gap-4 text-center">
            {["upload html", "get live link", "share anywhere"].map(
              (step, i) => (
                <div key={step} className="font-mono">
                  <div className="text-primary text-lg font-bold">0{i + 1}</div>
                  <div className="text-[10px] text-muted-foreground">
                    {step}
                  </div>
                </div>
              ),
            )}
          </div>
        </motion.div>
      </main>
    );
  }

  return (
    <main className="container mx-auto px-4 py-6">
      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
      >
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="font-mono text-lg font-bold">dashboard</h1>
            <p className="font-mono text-xs text-muted-foreground">
              {myProjects?.length ?? 0} project
              {myProjects?.length !== 1 ? "s" : ""} hosted
            </p>
          </div>
          <Button
            size="sm"
            className="font-mono text-xs gap-1.5"
            onClick={() => navigate({ to: "/upload" })}
            data-ocid="dashboard.primary_button"
          >
            <Upload className="h-3 w-3" />
            new project
          </Button>
        </div>

        {isAdmin ? (
          <Tabs defaultValue="mine" data-ocid="dashboard.tab">
            <TabsList className="font-mono text-xs h-8 mb-6">
              <TabsTrigger
                value="mine"
                className="text-xs"
                data-ocid="dashboard.tab"
              >
                my projects
              </TabsTrigger>
              <TabsTrigger
                value="all"
                className="text-xs gap-1.5"
                data-ocid="dashboard.tab"
              >
                <ShieldCheck className="h-3 w-3" />
                manage all
                {allProjects && (
                  <Badge
                    variant="secondary"
                    className="text-[9px] font-mono h-4 px-1"
                  >
                    {allProjects.length}
                  </Badge>
                )}
              </TabsTrigger>
            </TabsList>
            <TabsContent value="mine">
              <ProjectGrid
                projects={myProjects}
                isLoading={myLoading}
                isAdmin={!!isAdmin}
              />
            </TabsContent>
            <TabsContent value="all">
              <ProjectGrid
                projects={allProjects}
                isLoading={allLoading}
                isAdmin={!!isAdmin}
                emptyLabel="no projects on the platform yet"
              />
            </TabsContent>
          </Tabs>
        ) : (
          <ProjectGrid
            projects={myProjects}
            isLoading={myLoading}
            isAdmin={false}
          />
        )}
      </motion.div>
    </main>
  );
}

function ProjectGrid({
  projects,
  isLoading,
  isAdmin,
  emptyLabel = "no projects yet",
}: {
  projects?: any[];
  isLoading: boolean;
  isAdmin: boolean;
  emptyLabel?: string;
}) {
  const navigate = useNavigate();

  if (isLoading) {
    return (
      <div
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3"
        data-ocid="projects.loading_state"
      >
        {SKELETON_KEYS.map((k) => (
          <Skeleton key={k} className="h-36 w-full" />
        ))}
      </div>
    );
  }

  if (!projects || projects.length === 0) {
    return (
      <div
        className="flex flex-col items-center justify-center py-20 border border-dashed border-border"
        data-ocid="projects.empty_state"
      >
        <FolderOpen className="h-8 w-8 text-muted-foreground mb-3" />
        <p className="font-mono text-xs text-muted-foreground mb-4">
          {emptyLabel}
        </p>
        <Button
          size="sm"
          variant="outline"
          className="font-mono text-xs gap-1.5"
          onClick={() => navigate({ to: "/upload" })}
          data-ocid="projects.primary_button"
        >
          <Upload className="h-3 w-3" />
          upload your first project
        </Button>
      </div>
    );
  }

  return (
    <motion.div
      className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3"
      variants={{ visible: { transition: { staggerChildren: 0.05 } } }}
      initial="hidden"
      animate="visible"
    >
      {projects.map((project, i) => (
        <motion.div
          key={project.id}
          variants={{
            hidden: { opacity: 0, y: 12 },
            visible: { opacity: 1, y: 0 },
          }}
        >
          <ProjectCard project={project} isAdmin={isAdmin} index={i + 1} />
        </motion.div>
      ))}
    </motion.div>
  );
}
