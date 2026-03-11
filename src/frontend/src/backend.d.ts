import type { Principal } from "@icp-sdk/core/principal";
export interface Some<T> {
    __kind__: "Some";
    value: T;
}
export interface None {
    __kind__: "None";
}
export type Option<T> = Some<T> | None;
export interface ProjectInfo {
    id: string;
    title: string;
    contentHash: string;
    ownerId: string;
    createdAt: bigint;
    updatedAt: bigint;
}
export enum UserRole {
    admin = "admin",
    user = "user",
    guest = "guest"
}
export interface backendInterface {
    assignCallerUserRole(user: Principal, role: UserRole): Promise<void>;
    createProject(title: string, htmlContent: string): Promise<string>;
    deleteProject(projectId: string): Promise<string>;
    getCallerUserRole(): Promise<UserRole>;
    getProject(projectId: string): Promise<ProjectInfo | null>;
    getProjectContentHash(projectId: string): Promise<string | null>;
    getProjectHtml(projectId: string): Promise<string | null>;
    isCallerAdmin(): Promise<boolean>;
    kvDelete(projectId: string, key: string): Promise<void>;
    kvGet(projectId: string, key: string): Promise<string | null>;
    kvGetAll(projectId: string): Promise<Array<[string, string]>>;
    kvGetVersion(projectId: string): Promise<bigint>;
    kvSet(projectId: string, key: string, value: string): Promise<void>;
    listAllProjects(): Promise<Array<ProjectInfo>>;
    listMyProjects(): Promise<Array<ProjectInfo>>;
    updateProjectHtml(projectId: string, htmlContent: string): Promise<string>;
    updateProjectTitle(projectId: string, title: string): Promise<string>;
}
