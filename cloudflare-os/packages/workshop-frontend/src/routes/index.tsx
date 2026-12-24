import { classifyRpcError, logRpcFailure, rpcFailureDescription } from "../rpcErrors";
import { useState, useEffect, useRef, useCallback } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useKumoToastManager } from "@cloudflare/kumo";
import { ChatComposer as ChatInput } from "../features/chat/composer/ChatComposer";
import NebulaField from "../components/chat/NebulaField";
import HomeComposerTabBar from "../components/AppShell/HomeComposerTabBar";
import HomeTaskSuggestions from "../components/AppShell/HomeTaskSuggestions";
import {
  HOME_COMPOSER_TABS,
  DEFAULT_HOME_COMPOSER_TAB,
  draftScopeForTab,
  type HomeComposerMode,
} from "../components/AppShell/homeComposerTabs";
import { useAuthenticatedApi } from "../AuthContext";
import { RpcStub } from "capnweb";
import {
  Overseer,
  AiChatAuthorInfo,
  CapsuleSpecifier,
  ChatAttachmentHandle,
  MessageFormatRef,
  SlashCommandRequest,
} from "@gadgets/workshop-shared/api";
import {
  cacheModels,
  getStoredSelectedModel,
  persistSelectedModel,
  syncSelectedModel,
} from "../modelSelection";
import { useDocumentTitle } from "../useDocumentTitle";
import { homePromptFromSearch } from "../homePrompt";
import { composerDraftStorageKey } from "../features/chat/composer/draft/composerDraft";

type HomeSearch = {
  prompt?: string;
  cfos_native_state?: string;
  cfos_native_key?: string;
};

export const Route = createFileRoute("/")({
  component: HomePage,
  validateSearch: (search: Record<string, unknown>): HomeSearch => ({
    prompt: homePromptFromSearch(search.prompt),
    cfos_native_state: typeof search.cfos_native_state === "string"
      ? search.cfos_native_state : undefined,
    cfos_native_key: typeof search.cfos_native_key === "string"
      ? search.cfos_native_key : undefined,
  }),
});

// The Home page is the "new workspace" launcher. Persistent navigation (recents, favorites) lives
// in the AppShell rail, so this page focuses on a single thing: composing the first message of a
// new gadget — a centered column with a hero, the prompt composer, and a few task suggestions.
function HomePage() {
  return <HomePageContent prompt={Route.useSearch().prompt} />;
}

export function HomePageContent({ prompt }: HomeSearch) {
  useDocumentTitle("Home");

  const { authenticatedApi, currentUser, isCurrentUserConfirmed } = useAuthenticatedApi();
  // Whose remembered models to show: nobody's until the server has confirmed who is signed in.
  const userId = isCurrentUserConfirmed ? currentUser?.id : undefined;
  const navigate = useNavigate();
  const toasts = useKumoToastManager();

  const [models, setModels] = useState<AiChatAuthorInfo[]>([]);
  // The model list is fetched async below; until it settles the picker shows an honest
  // "Loading models…" rather than a bare "No agent" (which read as "no models available").
  const [modelsLoading, setModelsLoading] = useState(true);
  const [selectedModel, setSelectedModel] = useState<string | null>(null);
  // Bumped each time a task suggestion is picked; the composer re-seeds its text off the nonce.
  const [seed, setSeed] = useState<{ text: string; nonce: number } | null>(null);
  // The active stepped tab (Ask · Create · Build). Each tab keeps its own composer draft via a
  // tab-scoped draftStorageKey, so switching tabs never loses what you typed in another.
  const [activeTab, setActiveTab] = useState<HomeComposerMode>(DEFAULT_HOME_COMPOSER_TAB);
  const activeTabConfig =
    HOME_COMPOSER_TABS.find((tab) => tab.id === activeTab) ?? HOME_COMPOSER_TABS[0];

  useEffect(() => {
    if (!prompt) return;
    setSeed((previous) => ({ text: prompt, nonce: (previous?.nonce ?? 0) + 1 }));
    navigate({ to: "/", search: {}, replace: true });
  }, [navigate, prompt]);

  useEffect(() => {
    let cancelled = false;
    setModelsLoading(true);
    Promise.all([authenticatedApi.listModels(), syncSelectedModel(authenticatedApi)])
      .then(([list, syncedUserId]) => {
        if (cancelled) return;
        cacheModels(syncedUserId, list);
        setModels(list);
        setSelectedModel(getStoredSelectedModel(syncedUserId, list));
        setModelsLoading(false);
      })
      .catch((err) => {
        if (!cancelled) setModelsLoading(false);
        logRpcFailure("Failed to fetch models:", err);
        // Toast unless it's a connection error (reconnect refetches); a do-reset here already
        // survived the Worker's same-colo retry, so the user should hear about it.
        if (classifyRpcError(err) !== "connection") {
          toasts.add({ title: "Couldn't load AI models", variant: "error" });
        }
      })
      .finally(() => {
        if (!cancelled) setModelsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [authenticatedApi]);

  const handleModelChange = useCallback((value: string | null) => {
    setSelectedModel(value);
    persistSelectedModel(authenticatedApi, userId, value);
  }, [authenticatedApi, userId]);

  // Pre-create a provisional gadget as soon as the user starts interacting, so that navigation
  // after submit is instant. Same pattern as before — disposed on unmount if never consumed.
  const provisionalOverseerRef = useRef<{ stub: RpcStub<Overseer> } | null>(null);

  const ensureProvisionalGadget = useCallback(() => {
    if (!provisionalOverseerRef.current) {
      const overseer = authenticatedApi.newWorkspace();
      provisionalOverseerRef.current = { stub: overseer };
    }
  }, [authenticatedApi]);

  useEffect(() => {
    return () => {
      provisionalOverseerRef.current?.stub[Symbol.dispose]();
      provisionalOverseerRef.current = null;
    };
  }, []);

  const handleSend = useCallback(
    async (
      message: string | SlashCommandRequest,
      modelId: string | null,
      capsules?: CapsuleSpecifier[],
      attachments?: ChatAttachmentHandle[],
      formats?: MessageFormatRef[],
    ) => {
      try {
        ensureProvisionalGadget();
        const overseer = provisionalOverseerRef.current!.stub;
        // Pipeline both independent calls in one batch, but settle both before releasing the stub.
        const [chat, {id}] = await Promise.all([
          overseer.newChat(message, modelId, capsules, attachments, formats),
          overseer.getMetadata(),
        ]);
        provisionalOverseerRef.current?.stub[Symbol.dispose]();
        provisionalOverseerRef.current = null;
        // Open the conversation we just started.
        navigate({ to: "/workspace/$id", params: { id }, search: { chat } });
      } catch (err) {
        const transient = logRpcFailure("Failed to create gadget:", err,
            { reportSite: "workspace.create" });
        // A retry reuses the provisional gadget while the draft contains gadget-scoped references.
        if (!attachments?.length && !capsules?.length) {
          provisionalOverseerRef.current?.stub[Symbol.dispose]();
          provisionalOverseerRef.current = null;
        }
        if (!transient) {
          toasts.add({
            title: "Failed to create workspace",
            description: rpcFailureDescription(err),
            variant: "error",
          });
        }
        throw err;
      }
    },
    [ensureProvisionalGadget, navigate, toasts],
  );

  const getOverseer = useCallback((): RpcStub<Overseer> => {
    ensureProvisionalGadget();
    return provisionalOverseerRef.current!.stub;
  }, [ensureProvisionalGadget]);

  const createCapsuleGatekeeper = useCallback(
    (accountId: number, url: string) => {
      ensureProvisionalGadget();
      return provisionalOverseerRef.current!.stub.newGatekeeper(accountId, url);
    },
    [ensureProvisionalGadget],
  );

  return (
    // The brand base surface (bg-kumo-base), not a bare white page. A gorgeous cyan→violet nebula
    // drifts in the left gutter (reduced-motion- and no-WebGL-safe; see NebulaField), masked to fade
    // well before the centred composer so it never fights the prompt text.
    <div className="relative isolate flex min-h-full w-full flex-col items-center justify-start bg-kumo-base px-4 pb-16 pt-10 sm:px-8 sm:pt-16 lg:pt-24">
      <NebulaField />
      <div className="flex w-full max-w-2xl flex-col items-stretch gap-6">
        {/* Hero — the subtitle tracks the active tab's intent. Min-height holds the line so swapping
            tabs doesn't shift the layout. */}
        <header className="text-center">
          <h1 className="text-3xl font-semibold tracking-tight leading-tight text-kumo-default sm:text-4xl">
            What are we working on?
          </h1>
          <p className="mx-auto mt-3 min-h-[2.5rem] max-w-md text-[14px] leading-5 tracking-[-0.25px] text-kumo-subtle">
            {activeTabConfig.subtitle}
          </p>
        </header>

        {/* Stepped 1 · 2 · 3 tabs — Ask · Create · Build. Each keeps its own composer draft. */}
        <div className="flex justify-center">
          <HomeComposerTabBar
            tabs={HOME_COMPOSER_TABS}
            active={activeTab}
            onSelect={setActiveTab}
            panelId="home-composer-panel"
          />
        </div>

        {/* The composer is the single shared tabpanel; its draft + placeholder + suggestions swap
            per tab, but the underlying inputs persist (per-tab draftStorageKey). */}
        <div
          role="tabpanel"
          id="home-composer-panel"
          aria-labelledby={`home-tab-${activeTab}`}
          className="flex flex-col gap-8"
        >
          <ChatInput
            createCapsuleGatekeeper={createCapsuleGatekeeper}
            getOverseer={getOverseer}
            onSend={handleSend}
            isAgentActive={false}
            models={models}
            modelsLoading={modelsLoading}
            selectedModel={selectedModel === null ? null : { id: selectedModel }}
            onModelChange={handleModelChange}
            newChat
            offerFormats
            autoFocus
            minRows={3}
            placeholder={activeTabConfig.placeholder}
            seedText={seed?.text}
            seedNonce={seed?.nonce}
            draftStorageKey={currentUser
              ? composerDraftStorageKey(currentUser.id, draftScopeForTab(activeTab))
              : undefined}
          />

          {/* A few example work tasks for this tab's intent. Picking one seeds the composer above. */}
          <HomeTaskSuggestions
            mode={activeTab}
            onPick={(suggestion) =>
              setSeed((prev) => ({ text: suggestion, nonce: (prev?.nonce ?? 0) + 1 }))
            }
          />
        </div>
      </div>
    </div>
  );
}
