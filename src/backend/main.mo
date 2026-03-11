import Map "mo:core/Map";
import Array "mo:core/Array";
import Text "mo:core/Text";
import Time "mo:core/Time";
import Nat "mo:core/Nat";
import Int "mo:core/Int";
import Order "mo:core/Order";
import Iter "mo:core/Iter";
import Runtime "mo:core/Runtime";
import Principal "mo:core/Principal";

import AccessControl "authorization/access-control";
import MixinAuthorization "authorization/MixinAuthorization";
import MixinStorage "blob-storage/Mixin";
import Storage "blob-storage/Storage";

actor {
  include MixinStorage();

  // Integrate Authentication Component
  let accessControlState = AccessControl.initState();
  include MixinAuthorization(accessControlState);

  // Project Definitions
  type Project = {
    id : Text;
    user : Principal;
    title : Text;
    htmlContent : Text;
    contentHash : Text;
    createdAt : Int;
    updatedAt : Int;
    kvVersion : Nat;
    kvStore : Map.Map<Text, ProjectKVVersionedValue>;
  };

  type ProjectInfo = {
    id : Text;
    title : Text;
    ownerId : Text;
    contentHash : Text;
    createdAt : Int;
    updatedAt : Int;
  };

  type ProjectKVVersionedValue = {
    value : Text;
    version : Nat;
  };

  module ProjectInfo {
    public func compare(info1 : ProjectInfo, info2 : ProjectInfo) : Order.Order {
      // Compare by updatedAt first, then createdAt, then id
      switch (Int.compare(info2.updatedAt, info1.updatedAt)) {
        case (#equal) {
          switch (Int.compare(info2.createdAt, info1.createdAt)) {
            case (#equal) {
              Text.compare(info1.id, info2.id);
            };
            case (order) { order };
          };
        };
        case (order) { order };
      };
    };
  };

  let projects = Map.empty<Text, Project>();
  var nextProjectId = 1;

  func generateProjectId() : Text {
    let id = nextProjectId;
    nextProjectId += 1;
    id.toText();
  };

  func projectToProjectInfo(p : Project) : ProjectInfo {
    {
      id = p.id;
      title = p.title;
      ownerId = p.user.toText();
      contentHash = p.contentHash;
      createdAt = p.createdAt;
      updatedAt = p.updatedAt;
    };
  };

  func checkProjectOwnership(project : Project, caller : Principal) {
    if (project.user != caller and not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("Unauthorized: Only the project owner or admin can modify/delete this project");
    };
  };

  func checkProjectReadAccess(project : Project, caller : Principal) {
    if (project.user != caller and not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("Unauthorized: Only the project owner or admin can access this project's KV store");
    };
  };

  // Project Management
  public shared ({ caller }) func createProject(title : Text, htmlContent : Text) : async Text {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only logged in users can create projects");
    };
    let now = Time.now(); // Microseconds since epoch
    let id = generateProjectId();
    let project : Project = {
      id;
      user = caller;
      title;
      htmlContent;
      contentHash = id;
      createdAt = now;
      updatedAt = now;
      kvStore = Map.empty<Text, ProjectKVVersionedValue>();
      kvVersion = 1;
    };
    projects.add(id, project);
    id;
  };

  public shared ({ caller }) func updateProjectTitle(projectId : Text, title : Text) : async Text {
    switch (projects.get(projectId)) {
      case (null) { Runtime.trap("Project not found") };
      case (?project) {
        checkProjectOwnership(project, caller);
        let updatedProject : Project = {
          id = project.id;
          user = project.user;
          title;
          htmlContent = project.htmlContent;
          contentHash = project.contentHash;
          createdAt = project.createdAt;
          updatedAt = Time.now();
          kvVersion = project.kvVersion;
          kvStore = project.kvStore;
        };
        projects.add(projectId, updatedProject);
        projectId;
      };
    };
  };

  public shared ({ caller }) func updateProjectHtml(projectId : Text, htmlContent : Text) : async Text {
    switch (projects.get(projectId)) {
      case (null) { Runtime.trap("Project not found") };
      case (?project) {
        checkProjectOwnership(project, caller);
        let updatedProject : Project = {
          id = project.id;
          user = project.user;
          title = project.title;
          htmlContent;
          contentHash = project.contentHash;
          createdAt = project.createdAt;
          updatedAt = Time.now();
          kvVersion = project.kvVersion;
          kvStore = project.kvStore;
        };
        projects.add(projectId, updatedProject);
        projectId;
      };
    };
  };

  public shared ({ caller }) func deleteProject(projectId : Text) : async Text {
    switch (projects.get(projectId)) {
      case (null) { Runtime.trap("Project not found") };
      case (?project) {
        checkProjectOwnership(project, caller);
        projects.remove(projectId);
        projectId;
      };
    };
  };

  // Queries
  public query ({ caller }) func getProject(projectId : Text) : async ?ProjectInfo {
    switch (projects.get(projectId)) {
      case (?project) { ?projectToProjectInfo(project) };
      case (null) { null };
    };
  };

  public query ({ caller }) func getProjectHtml(projectId : Text) : async ?Text {
    switch (projects.get(projectId)) {
      case (?project) { ?project.htmlContent };
      case (null) { null };
    };
  };

  public query ({ caller }) func getProjectContentHash(projectId : Text) : async ?Text {
    switch (projects.get(projectId)) {
      case (?project) { ?project.contentHash };
      case (null) { null };
    };
  };

  public query ({ caller }) func listMyProjects() : async [ProjectInfo] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only logged in users can list their projects");
    };
    projects.values().toArray().map(func(p) { p }).filter(func(p) { p.user == caller }).map(func(p) { projectToProjectInfo(p) });
  };

  public query ({ caller }) func listAllProjects() : async [ProjectInfo] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Unauthorized: Only admins can list all projects");
    };
    projects.values().toArray().map(func(p) { p }).map(func(p) { projectToProjectInfo(p) });
  };

  // Key-Value Store APIs
  public shared ({ caller }) func kvSet(projectId : Text, key : Text, value : Text) : async () {
    switch (projects.get(projectId)) {
      case (null) { Runtime.trap("Project not found") };
      case (?project) {
        checkProjectOwnership(project, caller);
        let newVersion = project.kvVersion + 1;
        let entry : ProjectKVVersionedValue = {
          value;
          version = newVersion;
        };
        project.kvStore.add(key, entry);
        let updatedProject : Project = {
          id = project.id;
          user = project.user;
          title = project.title;
          htmlContent = project.htmlContent;
          contentHash = project.contentHash;
          createdAt = project.createdAt;
          updatedAt = project.updatedAt;
          kvStore = project.kvStore;
          kvVersion = newVersion;
        };
        projects.add(projectId, updatedProject);
      };
    };
  };

  public query ({ caller }) func kvGet(projectId : Text, key : Text) : async ?Text {
    switch (projects.get(projectId)) {
      case (null) { null };
      case (?project) {
        checkProjectReadAccess(project, caller);
        switch (project.kvStore.get(key)) {
          case (null) { null };
          case (?entry) { ?entry.value };
        };
      };
    };
  };

  public query ({ caller }) func kvGetAll(projectId : Text) : async [(Text, Text)] {
    switch (projects.get(projectId)) {
      case (null) { Runtime.trap("Project not found") };
      case (?project) {
        checkProjectReadAccess(project, caller);
        let entries = project.kvStore.toArray();
        entries.map(func((k, v)) { (k, v.value) });
      };
    };
  };

  public query ({ caller }) func kvGetVersion(projectId : Text) : async Nat {
    switch (projects.get(projectId)) {
      case (null) { 0 };
      case (?project) {
        checkProjectReadAccess(project, caller);
        project.kvVersion;
      };
    };
  };

  public shared ({ caller }) func kvDelete(projectId : Text, key : Text) : async () {
    switch (projects.get(projectId)) {
      case (null) { Runtime.trap("Project not found") };
      case (?project) {
        checkProjectOwnership(project, caller);
        let version = project.kvVersion;
        project.kvStore.remove(key);
        let updatedProject : Project = {
          id = project.id;
          user = project.user;
          title = project.title;
          htmlContent = project.htmlContent;
          contentHash = project.contentHash;
          createdAt = project.createdAt;
          updatedAt = project.updatedAt;
          kvStore = project.kvStore;
          kvVersion = version;
        };
        projects.add(projectId, updatedProject);
      };
    };
  };
};
