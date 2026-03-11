import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useNavigate, useParams } from "@tanstack/react-router";
import {
  ArrowLeft,
  Check,
  Copy,
  ExternalLink,
  Pencil,
  RefreshCw,
  Wifi,
} from "lucide-react";
import { motion } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { useActor } from "../hooks/useActor";
import { useInternetIdentity } from "../hooks/useInternetIdentity";
import { useGetProject } from "../hooks/useQueries";

const CAFFEINE_API_BRIDGE = `
<script>
(function() {
  const pending = {};
  let _msgId = 0;
  window.caffeineAPI = {
    getData: function(key) {
      return new Promise(function(res, rej) {
        const id = ++_msgId;
        pending[id] = {res, rej};
        window.parent.postMessage({type:'caffeineAPI',id,method:'getData',args:[key]}, '*');
      });
    },
    setData: function(key, value) {
      return new Promise(function(res, rej) {
        const id = ++_msgId;
        pending[id] = {res, rej};
        window.parent.postMessage({type:'caffeineAPI',id,method:'setData',args:[key,value]}, '*');
      });
    },
    subscribe: function(key, callback) {
      const id = ++_msgId;
      pending[id] = {res: callback, rej: function(){}};
      window.parent.postMessage({type:'caffeineAPI',id,method:'subscribe',args:[key]}, '*');
    },
    getProjectId: function() {
      return new Promise(function(res) {
        const id = ++_msgId;
        pending[id] = {res, rej: function(){}};
        window.parent.postMessage({type:'caffeineAPI',id,method:'getProjectId',args:[]}, '*');
      });
    },
    getUserId: function() {
      return new Promise(function(res) {
        const id = ++_msgId;
        pending[id] = {res, rej: function(){}};
        window.parent.postMessage({type:'caffeineAPI',id,method:'getUserId',args:[]}, '*');
      });
    }
  };
  window.addEventListener('message', function(e) {
    const msg = e.data;
    if (!msg || msg.type !== 'caffeineAPIResponse') return;
    const p = pending[msg.id];
    if (!p) return;
    if (msg.method === 'subscribe') {
      p.res(msg.value);
    } else {
      delete pending[msg.id];
      if (msg.error) p.rej(msg.error); else p.res(msg.value);
    }
  });
})();
<\/script>
`;

export default function ViewerPage() {
  const { projectId } = useParams({ strict: false }) as { projectId: string };
  const navigate = useNavigate();
  const { actor } = useActor();
  const { identity } = useInternetIdentity();

  const { data: project, isLoading: projectLoading } = useGetProject(projectId);

  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [htmlContent, setHtmlContent] = useState<string | null>(null);
  const [_currentHash, setCurrentHash] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [liveIndicator, setLiveIndicator] = useState(false);

  // Subscription tracking for kvGet polls
  const subscriptionsRef = useRef<
    Map<
      string,
      { intervalId: number; lastValue: string | null; pending_ids: number[] }
    >
  >(new Map());

  const buildSrcdoc = useCallback((html: string) => {
    return CAFFEINE_API_BRIDGE + html;
  }, []);

  // Initial load
  useEffect(() => {
    if (!actor || !projectId) return;
    let cancelled = false;
    (async () => {
      try {
        const [html, hash] = await Promise.all([
          actor.getProjectHtml(projectId),
          actor.getProjectContentHash(projectId),
        ]);
        if (cancelled) return;
        setHtmlContent(html);
        setCurrentHash(hash);
        setLoading(false);
      } catch {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [actor, projectId]);

  // Poll for content hash changes every 3s
  useEffect(() => {
    if (!actor || !projectId || loading) return;
    const intervalId = window.setInterval(async () => {
      try {
        const newHash = await actor.getProjectContentHash(projectId);
        setCurrentHash((prev) => {
          if (prev !== null && newHash !== null && newHash !== prev) {
            actor.getProjectHtml(projectId).then((html) => {
              if (html !== null) {
                setHtmlContent(html);
                setLiveIndicator(true);
                setTimeout(() => setLiveIndicator(false), 2000);
              }
            });
          }
          return newHash;
        });
      } catch {
        // ignore
      }
    }, 3000);
    return () => window.clearInterval(intervalId);
  }, [actor, projectId, loading]);

  // Handle postMessage from iframe
  useEffect(() => {
    const handler = async (event: MessageEvent) => {
      const msg = event.data;
      if (!msg || msg.type !== "caffeineAPI") return;
      if (!actor) return;

      const { id, method, args } = msg;

      try {
        if (method === "getData") {
          const value = await actor.kvGet(projectId, args[0]);
          iframeRef.current?.contentWindow?.postMessage(
            { type: "caffeineAPIResponse", id, method, value },
            "*",
          );
        } else if (method === "setData") {
          await actor.kvSet(projectId, args[0], args[1]);
          iframeRef.current?.contentWindow?.postMessage(
            { type: "caffeineAPIResponse", id, method, value: null },
            "*",
          );
        } else if (method === "getProjectId") {
          iframeRef.current?.contentWindow?.postMessage(
            { type: "caffeineAPIResponse", id, method, value: projectId },
            "*",
          );
        } else if (method === "getUserId") {
          const userId = identity?.getPrincipal().toString() ?? null;
          iframeRef.current?.contentWindow?.postMessage(
            { type: "caffeineAPIResponse", id, method, value: userId },
            "*",
          );
        } else if (method === "subscribe") {
          const key = args[0];
          const subKey = `${id}::${key}`;
          const existing = await actor.kvGet(projectId, key);
          iframeRef.current?.contentWindow?.postMessage(
            {
              type: "caffeineAPIResponse",
              id,
              method: "subscribe",
              value: existing,
            },
            "*",
          );
          const subIntervalId = window.setInterval(async () => {
            try {
              const newValue = await actor.kvGet(projectId, key);
              const sub = subscriptionsRef.current.get(subKey);
              if (sub && newValue !== sub.lastValue) {
                sub.lastValue = newValue;
                iframeRef.current?.contentWindow?.postMessage(
                  {
                    type: "caffeineAPIResponse",
                    id,
                    method: "subscribe",
                    value: newValue,
                  },
                  "*",
                );
              }
            } catch {
              // ignore
            }
          }, 3000);
          subscriptionsRef.current.set(subKey, {
            intervalId: subIntervalId,
            lastValue: existing,
            pending_ids: [id],
          });
        }
      } catch (error: any) {
        iframeRef.current?.contentWindow?.postMessage(
          {
            type: "caffeineAPIResponse",
            id,
            method,
            error: error?.message ?? "Unknown error",
          },
          "*",
        );
      }
    };

    window.addEventListener("message", handler);
    return () => window.removeEventListener("message", handler);
  }, [actor, projectId, identity]);

  // Cleanup subscriptions on unmount
  useEffect(() => {
    return () => {
      for (const sub of subscriptionsRef.current.values()) {
        window.clearInterval(sub.intervalId);
      }
      subscriptionsRef.current.clear();
    };
  }, []);

  const handleCopyLink = async () => {
    await navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    toast.success("Link copied!");
    setTimeout(() => setCopied(false), 2000);
  };

  const isOwner = identity?.getPrincipal().toString() === project?.ownerId;

  return (
    <div className="flex flex-col h-[calc(100vh-3rem)]">
      {/* Viewer toolbar */}
      <div className="border-b border-border bg-card px-3 py-1.5 flex items-center gap-2 shrink-0">
        <Button
          variant="ghost"
          size="icon"
          className="h-6 w-6 shrink-0"
          onClick={() => navigate({ to: "/" })}
          data-ocid="viewer.secondary_button"
        >
          <ArrowLeft className="h-3 w-3" />
        </Button>

        <div className="flex-1 min-w-0">
          {projectLoading ? (
            <Skeleton className="h-4 w-32" />
          ) : (
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-semibold truncate">
                {project?.title ?? projectId}
              </span>
              {liveIndicator && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                >
                  <Badge
                    variant="outline"
                    className="text-[9px] font-mono gap-1 text-primary border-primary/40"
                  >
                    <Wifi className="h-2.5 w-2.5" />
                    updated
                  </Badge>
                </motion.div>
              )}
            </div>
          )}
          <p className="font-mono text-[9px] text-muted-foreground">
            /view/{projectId}
          </p>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <Button
            variant="ghost"
            size="icon"
            className="h-6 w-6"
            onClick={handleCopyLink}
            title="Copy link"
            data-ocid="viewer.secondary_button"
          >
            {copied ? (
              <Check className="h-3 w-3 text-primary" />
            ) : (
              <Copy className="h-3 w-3" />
            )}
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-6 w-6"
            onClick={() => window.open(window.location.href, "_blank")}
            title="Open in new tab"
            data-ocid="viewer.link"
          >
            <ExternalLink className="h-3 w-3" />
          </Button>
          {isOwner && (
            <Button
              variant="ghost"
              size="icon"
              className="h-6 w-6"
              onClick={() => navigate({ to: `/upload?edit=${projectId}` })}
              title="Edit project"
              data-ocid="viewer.edit_button"
            >
              <Pencil className="h-3 w-3" />
            </Button>
          )}
          <Button
            variant="ghost"
            size="icon"
            className="h-6 w-6"
            onClick={async () => {
              if (!actor) return;
              setLoading(true);
              const html = await actor.getProjectHtml(projectId);
              setHtmlContent(html);
              setLoading(false);
            }}
            title="Reload"
            data-ocid="viewer.primary_button"
          >
            <RefreshCw className="h-3 w-3" />
          </Button>
        </div>
      </div>

      {/* Iframe */}
      <div className="flex-1 relative bg-white">
        {loading ? (
          <div
            className="absolute inset-0 flex items-center justify-center bg-background"
            data-ocid="viewer.loading_state"
          >
            <div className="font-mono text-xs text-muted-foreground flex items-center gap-2">
              <RefreshCw className="h-4 w-4 animate-spin" />
              loading project...
            </div>
          </div>
        ) : htmlContent === null ? (
          <div
            className="absolute inset-0 flex items-center justify-center bg-background"
            data-ocid="viewer.error_state"
          >
            <p className="font-mono text-xs text-muted-foreground">
              project not found
            </p>
          </div>
        ) : (
          <iframe
            ref={iframeRef}
            srcDoc={buildSrcdoc(htmlContent)}
            sandbox="allow-scripts allow-forms allow-popups"
            className="w-full h-full border-0"
            title={project?.title ?? projectId}
            data-ocid="viewer.canvas_target"
          />
        )}
      </div>
    </div>
  );
}
