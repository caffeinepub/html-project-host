import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ProjectInfo } from "../backend.d";
import { useActor } from "./useActor";

export function useListMyProjects() {
  const { actor, isFetching } = useActor();
  return useQuery<ProjectInfo[]>({
    queryKey: ["myProjects"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.listMyProjects();
    },
    enabled: !!actor && !isFetching,
    refetchInterval: 10000,
  });
}

export function useListAllProjects() {
  const { actor, isFetching } = useActor();
  return useQuery<ProjectInfo[]>({
    queryKey: ["allProjects"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.listAllProjects();
    },
    enabled: !!actor && !isFetching,
    refetchInterval: 10000,
  });
}

export function useGetProject(projectId: string) {
  const { actor, isFetching } = useActor();
  return useQuery<ProjectInfo | null>({
    queryKey: ["project", projectId],
    queryFn: async () => {
      if (!actor) return null;
      return actor.getProject(projectId);
    },
    enabled: !!actor && !isFetching && !!projectId,
  });
}

export function useGetProjectHtml(projectId: string) {
  const { actor, isFetching } = useActor();
  return useQuery<string | null>({
    queryKey: ["projectHtml", projectId],
    queryFn: async () => {
      if (!actor) return null;
      return actor.getProjectHtml(projectId);
    },
    enabled: !!actor && !isFetching && !!projectId,
  });
}

export function useGetProjectContentHash(projectId: string, enabled: boolean) {
  const { actor, isFetching } = useActor();
  return useQuery<string | null>({
    queryKey: ["projectHash", projectId],
    queryFn: async () => {
      if (!actor) return null;
      return actor.getProjectContentHash(projectId);
    },
    enabled: !!actor && !isFetching && !!projectId && enabled,
    refetchInterval: 3000,
  });
}

export function useIsAdmin() {
  const { actor, isFetching } = useActor();
  return useQuery<boolean>({
    queryKey: ["isAdmin"],
    queryFn: async () => {
      if (!actor) return false;
      return actor.isCallerAdmin();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useCreateProject() {
  const { actor } = useActor();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      title,
      htmlContent,
    }: { title: string; htmlContent: string }) => {
      if (!actor) throw new Error("Not connected");
      return actor.createProject(title, htmlContent);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["myProjects"] });
      qc.invalidateQueries({ queryKey: ["allProjects"] });
    },
  });
}

export function useUpdateProjectHtml() {
  const { actor } = useActor();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      projectId,
      htmlContent,
    }: { projectId: string; htmlContent: string }) => {
      if (!actor) throw new Error("Not connected");
      return actor.updateProjectHtml(projectId, htmlContent);
    },
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: ["myProjects"] });
      qc.invalidateQueries({ queryKey: ["allProjects"] });
      qc.invalidateQueries({ queryKey: ["projectHtml", vars.projectId] });
      qc.invalidateQueries({ queryKey: ["project", vars.projectId] });
    },
  });
}

export function useUpdateProjectTitle() {
  const { actor } = useActor();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      projectId,
      title,
    }: { projectId: string; title: string }) => {
      if (!actor) throw new Error("Not connected");
      return actor.updateProjectTitle(projectId, title);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["myProjects"] });
      qc.invalidateQueries({ queryKey: ["allProjects"] });
    },
  });
}

export function useDeleteProject() {
  const { actor } = useActor();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (projectId: string) => {
      if (!actor) throw new Error("Not connected");
      return actor.deleteProject(projectId);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["myProjects"] });
      qc.invalidateQueries({ queryKey: ["allProjects"] });
    },
  });
}
