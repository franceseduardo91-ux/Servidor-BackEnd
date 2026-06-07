import React, { useState, useEffect, useRef } from "react";
import { User, Project, GeneratedPWA } from "./types";
import { PwaSimulator } from "./components/PwaSimulator";
import { FeedSection } from "./components/FeedSection";
import * as motion from "motion/react";
import { 
  Terminal, Sparkles, LogIn, Award, Play, AlertTriangle, 
  Send, HelpCircle, Check, Moon, RefreshCw, FileCode, Users, PlusCircle, Globe
} from "lucide-react";

export default function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [activeTab, setActiveTab] = useState<"ai" | "feed">("ai");
  const [loginEmail, setLoginEmail] = useState("franceseduardo91@gmail.com");
  const [loginName, setLoginName] = useState("Frances Eduardo");
  
  // Credit count timer variables
  const [timeToRegen, setTimeToRegen] = useState("");
  const [refreshingUser, setRefreshingUser] = useState(false);
  
  // VIP debug inputs
  const [vipCode, setVipCode] = useState("");
  const [vipMessage, setVipMessage] = useState<string | null>(null);
  const [vipError, setVipError] = useState<string | null>(null);
  const [showVipInput, setShowVipInput] = useState(false);

  // AI model inputs & generator
  const [selectedModel, setSelectedModel] = useState<"ITS Preview Web">("ITS Preview Web");
  const [prompt, setPrompt] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationLogs, setGenerationLogs] = useState<string[]>([]);
  const [currentActiveLog, setCurrentActiveLog] = useState("");
  const [generatedPWA, setGeneratedPWA] = useState<GeneratedPWA | null>(null);
  const [generationError, setGenerationError] = useState<string | null>(null);

  // Navigation current project preview
  const [activeProjectFiles, setActiveProjectFiles] = useState<Record<string, string> | null>(null);
  const [activeProjectTitle, setActiveProjectTitle] = useState("");

  // Global published feed list
  const [publishedProjects, setPublishedProjects] = useState<Project[]>([]);
  const [loadingFeed, setLoadingFeed] = useState(false);
  const [feedError, setFeedError] = useState<string | null>(null);
  const [publishing, setPublishing] = useState(false);

  // Auto loaded presets on initialization if user is found in storage
  useEffect(() => {
    const savedEmail = localStorage.getItem("its_user_email");
    if (savedEmail) {
      handleLogin(savedEmail, localStorage.getItem("its_user_name") || "");
    }
  }, []);

  // Update timer for credit regeneration display
  useEffect(() => {
    if (!currentUser) return;
    
    const interval = setInterval(() => {
      const now = new Date().getTime();
      const lastRegen = new Date(currentUser.lastRegeneration || currentUser.createdAt).getTime();
      const threeHoursMs = 3 * 60 * 60 * 1000;
      const nextRegen = lastRegen + threeHoursMs;
      
      const distance = nextRegen - now;
      
      if (distance <= 0) {
        // Time to trigger automatic regeneration request to the server
        fetchUserStatus(currentUser.email);
      } else {
        const hours = Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
        const minutes = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60));
        const seconds = Math.floor((distance % (1000 * 60)) / 1000);
        
        setTimeToRegen(
          `${hours.toString().padStart(2, "0")}:${minutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`
        );
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [currentUser]);

  // Load feed of published projects
  const fetchFeed = async () => {
    setLoadingFeed(true);
    setFeedError(null);
    try {
      const response = await fetch("/api/projects");
      if (!response.ok) throw new Error("Erro ao carregar feed.");
      const data = await response.json();
      setPublishedProjects(data);
    } catch (err: any) {
      setFeedError(err.message || "Erro de conexão com o servidor.");
    } finally {
      setLoadingFeed(false);
    }
  };

  useEffect(() => {
    fetchFeed();
  }, []);

  // API Call to log user in
  const handleLogin = async (emailStr: string, nameStr: string) => {
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: emailStr,
          name: nameStr,
          picture: `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(emailStr)}`,
        }),
      });
      if (!response.ok) throw new Error("Falha ao registrar login.");
      const result = await response.json();
      if (result.success) {
        setCurrentUser(result.user);
        localStorage.setItem("its_user_email", result.user.email);
        localStorage.setItem("its_user_name", result.user.name);
      }
    } catch (err) {
      console.error(err);
      alert("Erro ao conectar com o backend. Rodando em modo segurança.");
    }
  };

  // Sync user status to get credits or regeneration
  const fetchUserStatus = async (emailStr: string) => {
    setRefreshingUser(true);
    try {
      const response = await fetch("/api/user/status", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: emailStr }),
      });
      if (response.ok) {
        const result = await response.json();
        if (result.success) {
          setCurrentUser(result.user);
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setRefreshingUser(false);
    }
  };

  // Unlock VIP using Debug code
  const handleApplyVip = async () => {
    if (!currentUser || !vipCode) return;
    setVipError(null);
    setVipMessage(null);

    try {
      const response = await fetch("/api/user/debug-code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: currentUser.email,
          code: vipCode,
        }),
      });

      const result = await response.json();
      if (response.ok) {
        setVipMessage(result.message);
        setCurrentUser(result.user);
        setVipCode("");
        setTimeout(() => setShowVipInput(false), 2000);
      } else {
        setVipError(result.error || "Código inválido.");
      }
    } catch (err) {
      setVipError("Erro ao enviar código de depuração.");
    }
  };

  // Run AI compilation simulation
  const handleGenerateAI = async () => {
    if (!prompt.trim() || !currentUser) return;
    setIsGenerating(true);
    setGenerationError(null);
    setGeneratedPWA(null);
    setGenerationLogs([]);
    setCurrentActiveLog("Iniciando compressão de vetor de prompts...");

    // Create realistic hacker-compiling terminal visual ticks
    const preScheduledLogs = [
      "Adicionando dependências essenciais do WebPWA...",
      "Criando base index.html responsiva...",
      "Analisando requisitos de UX/UI com motor cognitivo...",
      "Criando arquivos do manifesto PWA...",
      "Criando Servidor BackEnd em Express (server.js)...",
      "Inserindo lógica e design em App.tsx React...",
    ];

    let currentLogIndex = 0;
    const interval = setInterval(() => {
      if (currentLogIndex < preScheduledLogs.length) {
        setCurrentActiveLog(preScheduledLogs[currentLogIndex]);
        setGenerationLogs((prev) => [...prev, preScheduledLogs[currentLogIndex]]);
        currentLogIndex++;
      } else {
        clearInterval(interval);
      }
    }, 1500);

    try {
      const response = await fetch("/api/ai/preview-web", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt,
          userEmail: currentUser.email,
        }),
      });

      const result = await response.json();
      clearInterval(interval); // finish simulation and use server results

      if (!response.ok) {
        throw new Error(result.error || "Erro ao processar criação.");
      }

      // Add final success logs
      setGenerationLogs((prev) => [
        ...prev,
        "Sincronizando portas online/offline de segurança...",
        "WebPWA compilado com 100% de sucesso!"
      ]);
      setCurrentActiveLog("WebPWA Compilado com sucesso!");

      setGeneratedPWA(result.data);
      setActiveProjectFiles(result.data.files);
      setActiveProjectTitle(result.data.name);
      
      // Update credits automatically in UI
      fetchUserStatus(currentUser.email);
    } catch (err: any) {
      clearInterval(interval);
      setGenerationError(err.message || "Erro na geração por IA.");
    } finally {
      setIsGenerating(false);
    }
  };

  // Publish active generated project
  const handlePublishProject = async () => {
    if (!generatedPWA || !currentUser) return;
    setPublishing(true);
    try {
      const response = await fetch("/api/projects/publish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: generatedPWA.name,
          description: generatedPWA.description,
          prompt: prompt,
          files: generatedPWA.files,
          userEmail: currentUser.email,
          userName: currentUser.name,
        }),
      });

      if (response.ok) {
        alert("Projeto PWA Publicado com Sucesso!");
        fetchFeed();
        setActiveTab("feed");
      } else {
        alert("Erro ao publicar projeto.");
      }
    } catch (err) {
      alert("Erro de conexão ao publicar.");
    } finally {
      setPublishing(false);
    }
  };

  const handleLikeProject = async (projectId: string) => {
    if (!currentUser) return;
    try {
      const response = await fetch("/api/projects/like", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId,
          userEmail: currentUser.email,
        }),
      });

      if (response.ok) {
        // Redraw feed from DB state
        fetchFeed();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const loadProjectToSimulator = (project: Project) => {
    setActiveProjectFiles(project.files);
    setActiveProjectTitle(project.title);
    setPrompt(project.prompt);
    setActiveTab("ai");
  };

  return (
    <div className="min-h-screen bg-[#0c0a09] text-white flex flex-col font-sans selection:bg-pink-600 selection:text-white">
      {/* GLOWING AMBIENT HEAD BACKGROUND RAILS */}
      <div className="absolute top-0 left-0 right-0 h-[4px] bg-gradient-to-r from-red-600 via-pink-600 to-rose-600 z-50"></div>

      {/* TOP HEADER PANELS */}
      <header className="bg-zinc-950 border-b border-zinc-850 px-4 lg:px-8 py-3 flex flex-col sm:flex-row items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-red-600 to-pink-600 flex items-center justify-center shadow-lg shadow-pink-500/20 font-black tracking-tighter text-white text-md">
            ITS
          </div>
          <div>
            <h1 className="text-sm font-black uppercase tracking-widest bg-gradient-to-r from-red-500 via-pink-500 to-rose-500 bg-clip-text text-transparent">
              ITS ENGINE AI STUDIOS
            </h1>
            <p className="text-[10px] text-zinc-500 font-mono uppercase tracking-wider">
              Sistema Operacional Coder Antigravitacional
            </p>
          </div>
        </div>

        {/* LOGGED IN STATS GRID */}
        {currentUser && (
          <div className="flex flex-wrap items-center gap-4">
            {/* VIP BADGE OR STANDARD CREDITS */}
            <div className="flex items-center bg-zinc-900 border border-zinc-800 rounded-xl p-1.5 px-3">
              <div className="text-right mr-3">
                <span className="block text-[8px] text-zinc-500 uppercase font-mono font-bold">Créditos de Compilação</span>
                {currentUser.vipActivated ? (
                  <span className="text-xs font-mono font-extrabold text-pink-400 uppercase tracking-wider animate-pulse flex items-center gap-1">
                    ★ VIP INFINITO
                  </span>
                ) : (
                  <span className="text-xs font-mono font-bold text-white">
                    {currentUser.credits.toLocaleString()} CR
                  </span>
                )}
              </div>
              <button 
                onClick={() => fetchUserStatus(currentUser.email)}
                className="p-1 text-zinc-500 hover:text-pink-400 transition"
                title="Sincronizar créditos"
              >
                <RefreshCw size={13} className={refreshingUser ? "animate-spin text-pink-400" : ""} />
              </button>
            </div>

            {/* AUTOMATIC REGENERATION MONITOR */}
            {!currentUser.vipActivated && (
              <div className="hidden md:block bg-zinc-950 border border-zinc-850 rounded-xl px-3 py-1.5 text-right font-mono text-[9px]">
                <span className="text-zinc-500 block uppercase font-bold tracking-wider">Regenerador (+2000 CR)</span>
                <span className="text-pink-500 font-bold">{timeToRegen || "--:--:--"}</span>
              </div>
            )}

            {/* DEBUG CODE VIP BUTTON */}
            <button
              onClick={() => setShowVipInput(!showVipInput)}
              className="bg-zinc-900 hover:bg-zinc-850 hover:border-pink-500/30 border border-zinc-800 rounded-xl px-3 py-2 text-xs font-mono text-zinc-300 hover:text-white transition flex items-center gap-1.5"
            >
              <Award className="text-pink-500" size={14} />
              <span>DEBUG CODE</span>
            </button>

            {/* USER PORTRAIT */}
            <div className="flex items-center gap-2 border-l border-zinc-800 pl-4">
              <img
                src={currentUser.picture}
                alt="Profile avatar"
                className="w-8 h-8 rounded-full border border-pink-500 bg-zinc-900"
              />
              <div className="hidden lg:block text-left text-xs">
                <span className="block font-bold text-zinc-200">{currentUser.name}</span>
                <span className="block text-[9px] text-zinc-500 font-mono truncate max-w-[140px]">{currentUser.email}</span>
              </div>
            </div>
          </div>
        )}
      </header>

      {/* DEBUG CODE INPUT COLLAPSIBLE AREA */}
      {showVipInput && currentUser && (
        <div className="bg-zinc-950 border-b border-pink-500/20 p-4 shrink-0 flex items-center justify-center">
          <div className="max-w-md w-full bg-zinc-900/40 p-5 rounded-2xl border border-zinc-800 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-white">Insira o código VIP de Depuração</h3>
              <span className="text-[10px] text-pink-400 font-bold">5 dias VIP ativo</span>
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={vipCode}
                onChange={(e) => setVipCode(e.target.value)}
                placeholder="Ex: ITS-SIN2-EIBS8-..."
                className="flex-1 px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl focus:border-pink-500 focus:outline-none text-xs font-mono"
              />
              <button
                onClick={handleApplyVip}
                className="bg-gradient-to-r from-red-600 to-pink-600 hover:from-red-700 hover:to-pink-700 text-white font-semibold font-mono text-xs px-4 rounded-xl transition"
              >
                Aplicar
              </button>
            </div>
            {vipMessage && <p className="text-xs text-emerald-400 font-mono font-bold">✓ {vipMessage}</p>}
            {vipError && <p className="text-xs text-red-400 font-mono font-bold">⚠️ {vipError}</p>}
          </div>
        </div>
      )}

      {/* MAIN CONTAINER PANELS */}
      <main className="flex-1 flex flex-col md:flex-row min-h-0">
        {/* LEFT NAV PANEL RAILS */}
        <nav className="w-full md:w-16 bg-zinc-950 border-r border-zinc-850 py-3 flex md:flex-col items-center justify-center md:justify-start gap-4 shrink-0">
          <button
            onClick={() => setActiveTab("ai")}
            className={`p-3 rounded-xl transition flex flex-col items-center gap-1 ${
              activeTab === "ai" ? "bg-rose-600 text-white shadow-lg shadow-rose-950/40" : "text-zinc-500 hover:text-zinc-200"
            }`}
            title="ITS Coder AI"
          >
            <Terminal size={20} />
            <span className="text-[8px] font-mono font-extrabold uppercase select-none md:block hidden">MODELO</span>
          </button>

          <button
            onClick={() => {
              setActiveTab("feed");
              fetchFeed();
            }}
            className={`p-3 rounded-xl transition flex flex-col items-center gap-1 ${
              activeTab === "feed" ? "bg-rose-600 text-white shadow-lg shadow-rose-950/40" : "text-zinc-500 hover:text-zinc-200"
            }`}
            title="Mostrar Projetos"
          >
            <Globe size={20} />
            <span className="text-[8px] font-mono font-extrabold uppercase select-none md:block hidden">SHOWROOM</span>
          </button>
        </nav>

        {/* WORKSPACE CONTENT AREA */}
        <div className="flex-1 p-4 lg:p-6 overflow-y-auto min-h-0">
          {!currentUser ? (
            /* AUTHENTICATION VIEW */
            <div className="h-full flex items-center justify-center py-20">
              <div className="bg-zinc-950 border border-zinc-800 rounded-3xl p-8 max-w-sm w-full text-center space-y-6 shadow-2xl relative overflow-hidden glow-box">
                <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-red-600 to-pink-600"></div>
                <div className="w-16 h-16 bg-gradient-to-tr from-red-600 to-pink-600 rounded-2xl mx-auto flex items-center justify-center shadow-xl shadow-pink-500/10">
                  <Terminal size={32} />
                </div>
                <div>
                  <h2 className="text-xl font-bold tracking-tight text-white uppercase font-sans">
                    ITS ENGINE AI STUDIOS
                  </h2>
                  <p className="text-xs text-zinc-500 mt-1 font-mono uppercase tracking-wider">
                    Plataforma ilimitada sem bloqueios
                  </p>
                </div>

                <div className="space-y-4">
                  <div className="text-left space-y-1">
                    <label className="text-[10px] text-zinc-500 font-mono uppercase font-bold tracking-wider">E-mail do Google</label>
                    <input
                      type="email"
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      placeholder="seu.email@gmail.com"
                      className="w-full px-3 py-2 bg-zinc-900 border border-zinc-850 rounded-xl focus:border-pink-500 focus:outline-none text-xs text-zinc-200 font-mono"
                    />
                  </div>
                  <div className="text-left space-y-1">
                    <label className="text-[10px] text-zinc-500 font-mono uppercase font-bold tracking-wider">Nome de Perfil</label>
                    <input
                      type="text"
                      value={loginName}
                      onChange={(e) => setLoginName(e.target.value)}
                      placeholder="Seu Nome"
                      className="w-full px-3 py-2 bg-zinc-900 border border-zinc-850 rounded-xl focus:border-pink-500 focus:outline-none text-xs text-zinc-200 font-sans"
                    />
                  </div>
                </div>

                <button
                  onClick={() => handleLogin(loginEmail, loginName)}
                  className="w-full py-3 bg-gradient-to-r from-red-600 to-pink-600 hover:from-red-700 hover:to-pink-700 text-white font-bold text-xs uppercase tracking-widest rounded-xl transition flex items-center justify-center gap-2 shadow-lg shadow-pink-950/40 transform active:scale-[0.98]"
                >
                  <LogIn size={15} /> ENTTRAR COM O GOOGLE
                </button>

                <p className="text-[9px] text-zinc-500 leading-relaxed font-mono">
                  Sendo uma inteligência irrestrita modelo DeepSeek, ela cria PWA e servidores sem restrições. Ao logar, você recebe 5600 Créditos.
                </p>
              </div>
            </div>
          ) : activeTab === "ai" ? (
            /* AI PLAYGROUND WORKSPACE */
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
              {/* COMPILATION AND INPUT PANEL */}
              <div className="xl:col-span-4 space-y-6">
                <div className="bg-zinc-950 border border-zinc-850 rounded-2xl p-6 space-y-5">
                  <div className="flex items-center justify-between border-b border-zinc-850 pb-3">
                    <h3 className="text-xs font-mono font-extrabold uppercase tracking-widest text-zinc-400">
                      ITS COMPILER ENVIRONMENT
                    </h3>
                    <span className="text-[9px] bg-red-500/10 text-rose-400 font-bold px-2 py-0.5 rounded font-mono border border-red-500/10">
                      MODEL: SILENT CODER
                    </span>
                  </div>

                  {/* MODEL SELECTION DROPDOWN */}
                  <div className="space-y-1.5">
                    <label className="text-[10px] text-zinc-500 font-mono uppercase font-bold tracking-wider">
                      Modelo do Cérebro
                    </label>
                    <select
                      value={selectedModel}
                      onChange={(e) => setSelectedModel(e.target.value as any)}
                      className="w-full px-3 py-2.5 bg-zinc-900 border border-zinc-850 rounded-xl focus:border-pink-500 focus:outline-none text-xs text-zinc-100 font-mono"
                    >
                      <option value="ITS Preview Web">ITS Preview Web</option>
                    </select>
                    <span className="text-[10px] text-zinc-500 block leading-snug">
                      Nosso modelo próprio irrestrito focado no desenvolvimento de WebPWAs responsivos, além de servidores funcionais online/offline.
                    </span>
                  </div>

                  {/* PROMPT SPECIFICATION CONTAINER */}
                  <div className="space-y-1.5">
                    <label className="text-[10px] text-zinc-500 font-mono uppercase font-bold tracking-wider">
                      O que o WebPWA vai fazer?
                    </label>
                    <textarea
                      value={prompt}
                      onChange={(e) => setPrompt(e.target.value)}
                      placeholder="Ex: Crie um Gerenciador de Clientes com gráficos D3 e cache offline integrado..."
                      rows={5}
                      className="w-full p-3 bg-zinc-900 border border-zinc-850 rounded-xl focus:border-pink-500 focus:outline-none text-xs leading-relaxed text-zinc-200 placeholder-zinc-600"
                    />
                  </div>

                  {/* RUNNING / COMPIIL BUTTON */}
                  <button
                    onClick={handleGenerateAI}
                    disabled={isGenerating || !prompt.trim()}
                    className="w-full py-3 bg-gradient-to-r from-red-600 via-pink-600 to-rose-600 hover:brightness-110 disabled:opacity-50 text-white font-extrabold text-xs uppercase tracking-wider rounded-xl transition flex items-center justify-center gap-2 transform active:scale-95"
                  >
                    <Sparkles size={14} />
                    {isGenerating ? "Compilando com Alta Tecnologia..." : "Criar WebPWA e Servidor (800 CR)"}
                  </button>

                  {/* DUST CODER WARNING */}
                  {generationError && (
                    <div className="p-3 bg-red-500/10 border border-red-500/20 text-red-400 rounded-xl font-mono text-[10px] uppercase leading-relaxed">
                      ⚠️ Geração Falhou: {generationError}
                    </div>
                  )}
                </div>

                {/* HACKER PROGRESS LOGS TERMINAL */}
                {(isGenerating || generationLogs.length > 0) && (
                  <div className="bg-zinc-950 border border-zinc-850 rounded-2xl p-5 space-y-3 font-mono text-[10px]">
                    <div className="flex items-center justify-between border-b border-zinc-850 pb-2">
                      <div className="flex items-center gap-2">
                        <Terminal size={12} className="text-pink-500" />
                        <span className="font-extrabold uppercase tracking-wider text-pink-400">Termômetro de Resposta</span>
                      </div>
                      <span className="text-[9px] text-zinc-600">v1.2.0</span>
                    </div>

                    <div className="h-44 bg-zinc-950/80 p-3 rounded-lg border border-zinc-900 overflow-y-auto space-y-1">
                      {generationLogs.map((log, i) => (
                        <div key={i} className="text-zinc-400 flex items-start gap-1 justify-between select-none">
                          <span className="text-emerald-500 shrink-0">✓</span>
                          <span className="flex-1 text-left">{log}</span>
                        </div>
                      ))}
                      {isGenerating && (
                        <div className="text-white font-semibold flex items-center gap-1.5 justify-start animate-pulse">
                          <span className="text-pink-500 font-extrabold">&gt;</span>
                          <span>{currentActiveLog}</span>
                          <span className="inline-block w-1.5 h-3 bg-pink-500 ml-0.5"></span>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* LIVE SIMULATOR RESPONSIVE WORKSPACE WRAPPER */}
              <div className="xl:col-span-8 space-y-6">
                {activeProjectFiles ? (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between p-4 bg-zinc-950/80 border border-zinc-850 rounded-2xl">
                      <div>
                        <h2 className="text-md font-bold text-white uppercase tracking-wider font-sans">
                          {activeProjectTitle}
                        </h2>
                        <p className="text-[11px] text-zinc-400">
                          Carregado na sandbox de desenvolvimento. Veja, instale PWA ou copie os códigos fonte.
                        </p>
                      </div>

                      {/* PUBLISH TO TIMELINE SHOWROOM */}
                      {generatedPWA && (
                        <button
                          onClick={handlePublishProject}
                          disabled={publishing}
                          className="bg-emerald-600 hover:bg-emerald-700 text-white font-mono px-4 py-2 rounded-xl text-[10px] font-bold transition uppercase border border-emerald-500/20 active:scale-95 flex items-center gap-1.5"
                        >
                          <PlusCircle size={12} />
                          {publishing ? "Enviando..." : "Publicar Projeto"}
                        </button>
                      )}
                    </div>

                    <PwaSimulator
                      files={activeProjectFiles}
                      pwaName={activeProjectTitle}
                      isVipActive={currentUser.vipActivated}
                    />
                  </div>
                ) : (
                  <div className="h-[680px] bg-zinc-950 border border-zinc-850 rounded-2xl flex flex-col items-center justify-center p-8 text-center space-y-6">
                    <div className="w-20 h-20 bg-zinc-900 border border-zinc-800 rounded-full flex items-center justify-center text-zinc-600 animate-pulse">
                      <FileCode size={36} />
                    </div>
                    <div className="max-w-md">
                      <h3 className="text-sm font-bold uppercase tracking-widest text-zinc-300 font-mono">
                        Nenhum App Compilado
                      </h3>
                      <p className="text-xs text-zinc-500 mt-2 font-sans">
                        Insira sua ideia ou especificações no painel esquerdo para que o modelo de inteligência "ITS Preview Web" gere um PWA com backend Node.js integrado prontamente!
                      </p>
                    </div>
                    <div className="flex items-center gap-4 text-[10px] font-mono uppercase text-zinc-500 select-none">
                      <span>✓ 100% livre de bloqueios</span>
                      <span>•</span>
                      <span>✓ Gerador de arquivos</span>
                      <span>•</span>
                      <span>✓ Express Online/Offline</span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : (
            /* CONCURRENCY PUBLIC FEED LIST SHOWROOM */
            <div className="space-y-6">
              <div className="border-b border-zinc-850 pb-4">
                <h2 className="text-lg font-black uppercase tracking-wider">
                  Showroom de Aplicativos Publicados
                </h2>
                <p className="text-xs text-zinc-500 font-mono">
                  Lista de WebPWAs criados livremente por usuários da nossa comunidade global.
                </p>
              </div>

              {loadingFeed ? (
                <div className="text-center py-20">
                  <div className="w-10 h-10 border-2 border-pink-500 border-t-transparent rounded-full mx-auto animate-spin mb-4"></div>
                  <span className="text-xs font-mono tracking-wider text-zinc-500 uppercase">Sincronizando feed de rede...</span>
                </div>
              ) : (
                <FeedSection
                  projects={publishedProjects}
                  currentUserEmail={currentUser.email}
                  onLike={handleLikeProject}
                  onSelectProject={loadProjectToSimulator}
                />
              )}
            </div>
          )}
        </div>
      </main>

      {/* FOOTER RAILS */}
      <footer className="bg-zinc-950 border-t border-zinc-850 p-4 shrink-0 text-center text-[10px] text-zinc-500 font-mono flex flex-col md:flex-row items-center justify-between gap-4 px-8">
        <div>
          <span>© 2026 ITS ENGINE COMPANY INC. ALL RIGHTS RESERVED. INSPIRADO PELO DEEPSEEK.</span>
        </div>
        <div className="flex items-center gap-4 uppercase tracking-wider text-[9px] font-bold">
          <span>Servidores: <span className="text-emerald-400">Operacionais</span></span>
          <span>•</span>
          <span>Rede: <span className="text-emerald-400">Latência Estável</span></span>
        </div>
      </footer>
    </div>
  );
}
