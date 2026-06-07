import React, { useState, useEffect, useRef } from "react";
import { Monitor, Phone, Download, FolderGit2, Play, Cpu, AlertTriangle, CheckCircle, ExternalLink, RefreshCw } from "lucide-react";

interface PwaSimulatorProps {
  files: Record<string, string>;
  pwaName: string;
  isVipActive: boolean;
}

export function PwaSimulator({ files, pwaName, isVipActive }: PwaSimulatorProps) {
  const [activeTab, setActiveTab] = useState<"viewport" | "files" | "server">("viewport");
  const [selectedFile, setSelectedFile] = useState<string>("App.tsx");
  const [deviceMode, setDeviceMode] = useState<"mobile" | "desktop">("mobile");
  const [installState, setInstallState] = useState<"idle" | "prompt" | "installing" | "installed">("idle");
  const [installerProgress, setInstallerProgress] = useState(0);
  const [iframeKey, setIframeKey] = useState(0);
  const [pwaAppRunning, setPwaAppRunning] = useState(true);

  const iframeRef = useRef<HTMLIFrameElement>(null);

  // Compile code payload for iframe srcdoc
  const compileSrcDoc = () => {
    const html = files["index.html"] || "<html><body><div id='root'></div></body></html>";
    const tsx = files["App.tsx"] || "export default function App() { return <div>No App Code</div> }";
    const css = files["index.css"] || "";

    // Clean up JSX/TSX so Babel can compile it in a browser context.
    // We strip ES6 imports and default export declarations
    let cleanTsx = tsx
      .replace(/import\s+.*?\s+from\s+['"].*?['"];?/g, "") // remove imports
      .replace(/export\s+default\s+function\s+App/g, "function App")
      .replace(/export\s+function\s+App/g, "function App")
      .replace(/export\s+default/g, ""); // strip default exports

    // If React isn't in scope, assign hooks to window
    const scriptGlue = `
      const { useState, useEffect, useMemo, useCallback, useRef, useReducer } = React;
    `;

    // Package inside HTML template utilizing react/babel standalone
    const srcDoc = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <title>${pwaName}</title>
        <!-- Tailwind CSS -->
        <script src="https://cdn.tailwindcss.com"></script>
        <script>
          tailwind.config = {
            theme: {
              extend: {
                colors: {
                  its: {
                    red: '#ef4444',
                    pink: '#ec4899',
                    neon: '#f43f5e'
                  }
                }
              }
            }
          }
        </script>
        <!-- React & Babel Standalone Dependencies -->
        <script src="https://unpkg.com/react@18/umd/react.development.js" crossorigin></script>
        <script src="https://unpkg.com/react-dom@18/umd/react-dom.development.js" crossorigin></script>
        <script src="https://unpkg.com/@babel/standalone/babel.min.js"></script>
        
        <style>
          ${css}
          /* Custom styles for live environment */
          body {
            margin: 0;
            padding: 12px;
            font-family: system-ui, -apple-system, sans-serif;
            background: #09090b;
            color: #f4f4f5;
          }
        </style>
      </head>
      <body>
        <div id="root"></div>

        <script type="text/babel">
          ${scriptGlue}
          
          try {
            // Evaluated Code
            ${cleanTsx}
            
            const root = ReactDOM.createRoot(document.getElementById('root'));
            root.render(<App />);
          } catch (e) {
            document.getElementById('root').innerHTML = \`
              <div style="background: rgba(239, 68, 68, 0.1); border: 1px solid rgba(239, 68, 68, 0.3); padding: 16px; border-radius: 12px; color: #f87171; font-family: monospace; font-size: 13px;">
                <h3 style="margin-top: 0; font-weight: bold; font-family: sans-serif;">⚠️ Erro de Compilação no App.tsx</h3>
                <pre style="white-space: pre-wrap; word-break: break-all;">\${e.message}</pre>
                <p style="margin-bottom: 0; font-size: 11px; color: #a1a1aa; font-family: sans-serif;">Certifique-se de que a sintaxe React e JSX foram seguidas corretamente.</p>
              </div>
            \`;
          }
        </script>
      </body>
      </html>
    `;

    return srcDoc;
  };

  const handleInstallClick = () => {
    if (installState === "idle") {
      setInstallState("prompt");
    }
  };

  const executeInstallSim = () => {
    setInstallState("installing");
    setInstallerProgress(0);
  };

  useEffect(() => {
    let timer: any;
    if (installState === "installing") {
      timer = setInterval(() => {
        setInstallerProgress((prev) => {
          if (prev >= 100) {
            clearInterval(timer);
            setInstallState("installed");
            return 100;
          }
          return prev + 10;
        });
      }, 150);
    }
    return () => clearInterval(timer);
  }, [installState]);

  const copyCode = () => {
    const text = files[selectedFile] || "";
    navigator.clipboard.writeText(text);
    alert("Código copiado para a área de transferência!");
  };

  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden shadow-2xl flex flex-col h-[680px]">
      {/* Simulator Control Header */}
      <div className="bg-zinc-950 px-4 py-3 border-b border-zinc-800 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex gap-1.5">
            <span className="w-3 h-3 rounded-full bg-red-500/85"></span>
            <span className="w-3 h-3 rounded-full bg-yellow-500/85"></span>
            <span className="w-3 h-3 rounded-full bg-green-500/85"></span>
          </div>
          <span className="text-xs text-zinc-400 font-mono font-bold uppercase tracking-wider">
            ITS SANDBOX VIEWPORT
          </span>
        </div>

        {/* View mode switches */}
        <div className="flex bg-zinc-900 border border-zinc-800 rounded-lg p-0.5 text-xs font-mono">
          <button
            onClick={() => setActiveTab("viewport")}
            className={`px-3 py-1 rounded transition flex items-center gap-1.5 ${
              activeTab === "viewport" ? "bg-rose-600 text-white shadow" : "text-zinc-400 hover:text-white"
            }`}
          >
            <Play size={12} /> VER
          </button>
          <button
            onClick={() => setActiveTab("files")}
            className={`px-3 py-1 rounded transition flex items-center gap-1.5 ${
              activeTab === "files" ? "bg-rose-600 text-white shadow" : "text-zinc-400 hover:text-white"
            }`}
          >
            <FolderGit2 size={12} /> ARQUIVOS
          </button>
          <button
            onClick={() => setActiveTab("server")}
            className={`px-3 py-1 rounded transition flex items-center gap-1.5 ${
              activeTab === "server" ? "bg-rose-600 text-white shadow" : "text-zinc-400 hover:text-white"
            }`}
          >
            <Cpu size={12} /> SERVIDOR
          </button>
        </div>

        {/* Devices options */}
        {activeTab === "viewport" && (
          <div className="flex bg-zinc-900 border border-zinc-800 rounded-lg p-0.5">
            <button
              onClick={() => setDeviceMode("mobile")}
              className={`p-1.5 rounded transition ${deviceMode === "mobile" ? "text-pink-400" : "text-zinc-500"}`}
              title="Modo Smartphone"
            >
              <Phone size={14} />
            </button>
            <button
              onClick={() => setDeviceMode("desktop")}
              className={`p-1.5 rounded transition ${deviceMode === "desktop" ? "text-pink-400" : "text-zinc-500"}`}
              title="Modo Monitor"
            >
              <Monitor size={14} />
            </button>
            <button
              onClick={() => setIframeKey((prev) => prev + 1)}
              className="p-1.5 rounded text-zinc-500 hover:text-white transition"
              title="Recarregar"
            >
              <RefreshCw size={14} />
            </button>
          </div>
        )}
      </div>

      {/* Main Content Pane */}
      <div className="flex-1 bg-zinc-950/70 p-4 relative overflow-y-auto min-h-0 flex justify-center items-center">
        {/* VIEWPORT TAB */}
        {activeTab === "viewport" && (
          <div className="w-full h-full flex flex-col items-center justify-center relative">
            {/* INSTALL BANNER */}
            {installState === "idle" && (
              <div className="absolute top-0 left-0 right-0 z-20 bg-gradient-to-r from-zinc-900 to-zinc-950 border-b border-pink-500/20 px-4 py-2 flex items-center justify-between text-xs animate-pulse">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-pink-500"></span>
                  <span className="text-zinc-300 font-medium font-mono">PWA Disponível: {pwaName}</span>
                </div>
                <button
                  onClick={handleInstallClick}
                  className="bg-pink-600/20 hover:bg-pink-600 border border-pink-500 text-pink-300 hover:text-white font-semibold font-mono text-[10px] px-2.5 py-1 rounded transition"
                >
                  <Download className="inline mr-1" size={10} /> INSTALAR PWA
                </button>
              </div>
            )}

            {/* MOCK INSTALL MODALS */}
            {installState === "prompt" && (
              <div className="absolute inset-0 bg-transparent backdrop-blur-md z-30 flex items-center justify-center p-4">
                <div className="bg-zinc-900 border border-pink-500/30 rounded-2xl p-6 max-w-sm w-full space-y-4 glow-box text-center">
                  <div className="w-16 h-16 bg-pink-500/10 border border-pink-500/20 rounded-2xl mx-auto flex items-center justify-center">
                    <Download className="text-pink-500" size={32} />
                  </div>
                  <div>
                    <h3 className="text-md font-bold text-white uppercase tracking-wider font-sans">Instalar {pwaName}</h3>
                    <p className="text-xs text-zinc-400 mt-1">Deseja adicionar este aplicativo à sua tela de início simulada?</p>
                  </div>
                  <div className="bg-zinc-950/80 p-3 rounded-lg text-[10px] font-mono text-left space-y-1.5 border border-zinc-800">
                    <div className="text-zinc-500">PROVEDOR: <span className="text-zinc-300">ITS preview engine</span></div>
                    <div className="text-zinc-500">MODO: <span className="text-pink-400 font-bold">PWA STANDALONE</span></div>
                    <div className="text-zinc-500">PERMISSÕES: <span className="text-zinc-300">Offline Cache, Mock Server</span></div>
                  </div>
                  <div className="grid grid-cols-2 gap-2 pt-2">
                    <button
                      onClick={() => setInstallState("idle")}
                      className="py-2 rounded-lg border border-zinc-800 hover:bg-zinc-800 text-zinc-400 text-xs transition font-semibold"
                    >
                      Cancelar
                    </button>
                    <button
                      onClick={executeInstallSim}
                      className="py-2 rounded-lg bg-gradient-to-r from-rose-600 to-pink-600 hover:from-rose-700 hover:to-pink-700 text-white text-xs transition font-semibold"
                    >
                      Confirmar
                    </button>
                  </div>
                </div>
              </div>
            )}

            {installState === "installing" && (
              <div className="absolute inset-0 bg-transparent backdrop-blur-md z-30 flex items-center justify-center p-4">
                <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 max-w-xs w-full space-y-4 text-center">
                  <div className="w-12 h-12 bg-pink-500/10 border border-pink-500/20 rounded-full mx-auto flex items-center justify-center animate-spin">
                    <Cpu className="text-pink-400" size={24} />
                  </div>
                  <div>
                    <p className="text-xs font-mono font-bold text-white uppercase tracking-widest animate-pulse">INSTALANDO PWA...</p>
                    <p className="text-[10px] text-zinc-400 mt-0.5">Criando atalhos e cache de serviço local</p>
                  </div>
                  <div className="w-full bg-zinc-950 rounded-full h-1.5 overflow-hidden">
                    <div className="bg-gradient-to-r from-pink-500 to-rose-500 h-full transition-all duration-150" style={{ width: `${installerProgress}%` }}></div>
                  </div>
                  <span className="text-xs lg:text-sm font-mono text-zinc-500">{installerProgress}%</span>
                </div>
              </div>
            )}

            {installState === "installed" && (
              <div className="absolute inset-0 bg-transparent backdrop-blur-md z-30 flex items-center justify-center p-4">
                <div className="bg-zinc-900 border border-emerald-500/20 rounded-2xl p-6 max-w-sm w-full space-y-4 text-center">
                  <div className="w-16 h-16 bg-emerald-500/10 border border-emerald-500/20 rounded-full mx-auto flex items-center justify-center">
                    <CheckCircle className="text-emerald-400 animate-bounce" size={32} />
                  </div>
                  <div>
                    <h3 className="text-md font-bold text-white uppercase tracking-wider font-sans">PWA INSTALADO!</h3>
                    <p className="text-xs text-zinc-400 mt-1">Este WebPWA agora está fixado no smartphone de desenvolvimento privado.</p>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <button
                      onClick={() => setInstallState("idle")}
                      className="py-2 rounded-lg bg-zinc-800 hover:bg-zinc-750 text-white text-xs transition font-semibold"
                    >
                      Voltar ao Editor
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* EMBEDDED IFRAME INTERACTIVE PANE */}
            {deviceMode === "mobile" ? (
              /* PHONE SKIN LAYER */
              <div className="w-[320px] h-[540px] bg-zinc-950 rounded-[44px] p-3.5 border-4 border-zinc-800 shadow-2xl relative flex flex-col glow-box transition-all">
                {/* Speaker pill notch */}
                <div className="absolute top-5 left-1/2 -translate-x-1/2 w-28 h-5 bg-zinc-800 rounded-full z-10 flex items-center justify-center">
                  <span className="w-8 h-1 bg-zinc-900 rounded-full"></span>
                  <span className="w-2 h-2 bg-zinc-900 rounded-full ml-2"></span>
                </div>
                
                {/* Top Phone Status bar */}
                <div className="h-6 flex items-center justify-between px-6 text-zinc-400 font-mono text-[9px] select-none pt-1">
                  <span>9:41</span>
                  <div className="flex items-center gap-1.5">
                    <span>5G LTE</span>
                    <span className="w-3.5 h-2 bg-zinc-800 border border-zinc-500 rounded-sm inline-block relative overflow-hidden">
                      <span className="absolute left-0 top-0 bottom-0 bg-pink-500 w-[95%]"></span>
                    </span>
                  </div>
                </div>

                {/* Simulated frame content container */}
                <div className="flex-1 bg-zinc-950 rounded-[32px] overflow-hidden relative border border-zinc-900/60 flex flex-col">
                  <iframe
                    key={iframeKey}
                    ref={iframeRef}
                    title="ITS PWA Live Monitor"
                    className="w-full h-full border-none bg-zinc-950"
                    sandbox="allow-scripts allow-same-origin allow-modals"
                    srcDoc={compileSrcDoc()}
                  />
                </div>

                {/* Virtual home indicator button */}
                <div className="h-4 flex items-center justify-center">
                  <span className="w-20 h-1 bg-zinc-700 rounded-full"></span>
                </div>
              </div>
            ) : (
              /* DESKTOP MONITOR SKIN LAYER */
              <div className="w-full h-full bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden shadow-2xl flex flex-col transition-all">
                {/* Browser top border skin */}
                <div className="bg-zinc-950 p-2 border-b border-zinc-800 flex items-center gap-2 text-xs text-zinc-400 font-mono">
                  <div className="flex gap-1">
                    <span className="w-2 h-2 rounded-full bg-red-500/40"></span>
                    <span className="w-2 h-2 rounded-full bg-yellow-500/40"></span>
                    <span className="w-2 h-2 rounded-full bg-green-500/40"></span>
                  </div>
                  <div className="bg-zinc-900 px-3 py-1 rounded text-[10px] w-full max-w-sm truncate border border-zinc-850">
                    https://dev.its-studios.io/pwa/${pwaName.toLowerCase().replace(/[^a-z0-9]/g, "-")}
                  </div>
                </div>
                <iframe
                  key={iframeKey}
                  ref={iframeRef}
                  title="ITS PWA Live Desktop Monitor"
                  className="w-full flex-grow border-none bg-zinc-950"
                  sandbox="allow-scripts allow-same-origin allow-modals"
                  srcDoc={compileSrcDoc()}
                />
              </div>
            )}
          </div>
        )}

        {/* FILES EXPLORER TAB */}
        {activeTab === "files" && (
          <div className="w-full h-full flex font-mono text-xs overflow-hidden absolute inset-0">
            {/* Sidebar Folder Explorer tree */}
            <div className="w-48 bg-zinc-950/80 border-r border-zinc-850 p-3 space-y-3 shrink-0 flex flex-col overflow-y-auto">
              <div className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider">ESTRUTURA PWA</div>
              <div className="space-y-1">
                {Object.keys(files).map((fileName) => (
                  <button
                    key={fileName}
                    onClick={() => setSelectedFile(fileName)}
                    className={`w-full text-left p-1.5 rounded transition truncate block ${
                      selectedFile === fileName ? "bg-rose-600/10 text-rose-400 font-bold border border-rose-500/25" : "text-zinc-400 hover:text-white"
                    }`}
                  >
                    📄 {fileName}
                  </button>
                ))}
              </div>
              <div className="pt-2 border-t border-zinc-850/60 mt-auto">
                <span className="text-[9px] text-zinc-500 block uppercase font-bold">REQUISITOS COM COMPILAÇÃO</span>
                <span className="text-[9px] text-zinc-400 font-bold block mt-1">Babel Compiler: Ativo</span>
                <span className="text-[9px] text-emerald-400 inline-block font-bold mt-0.5 bg-emerald-500/10 px-1 py-0.5 rounded">Tailwind v4 CDN</span>
              </div>
            </div>

            {/* Expanded file content / Copy panel */}
            <div className="flex-1 flex flex-col bg-zinc-950 min-w-0">
              <div className="bg-zinc-900/60 border-b border-zinc-850 px-4 py-2 flex items-center justify-between">
                <span className="text-zinc-300 font-bold">{selectedFile}</span>
                <button
                  onClick={copyCode}
                  className="bg-zinc-800 hover:bg-zinc-700 text-white font-mono px-3 py-1 rounded text-[10px] transition uppercase border border-zinc-700 flex items-center gap-1"
                >
                  <Download size={11} /> copiar código
                </button>
              </div>
              <div className="flex-1 p-4 overflow-auto min-h-0">
                <pre className="text-zinc-300 whitespace-pre font-mono leading-relaxed text-[11px] select-text">
                  {(files[selectedFile] || "").split("\n").map((line, i) => (
                    <div key={i} className="table-row">
                      <span className="table-cell text-zinc-600 text-right pr-4 select-none w-8 text-[10px]">{i + 1}</span>
                      <span className="table-cell">{line}</span>
                    </div>
                  ))}
                </pre>
              </div>
            </div>
          </div>
        )}

        {/* SERVER LOGS / SETTINGS TAB */}
        {activeTab === "server" && (
          <div className="w-full h-full flex flex-col font-mono text-zinc-300 text-xs p-4 bg-zinc-950">
            <div className="flex items-center justify-between border-b border-zinc-850 pb-2 mb-3">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping"></span>
                <span className="font-bold uppercase tracking-wider text-white">Servidor Backend Ativo</span>
              </div>
              <span className="bg-zinc-900 border border-zinc-800 text-[10px] text-zinc-400 font-mono px-2 py-0.5 rounded">
                SIMULADO PORT: 4000
              </span>
            </div>

            <div className="space-y-4 flex-1 overflow-y-auto">
              <div className="p-3 bg-zinc-900 border border-zinc-800 rounded-lg space-y-1.5 leading-relaxed text-zinc-400">
                <p className="text-white font-semibold">Configuração do Arquivo de Start:</p>
                <code className="text-pink-400 text-[11px] block select-all bg-zinc-950 p-2 rounded border border-zinc-850">
                  node server.js
                </code>
                <p className="text-[10px] mt-2">
                  Nosso modelo auto-configurou um micro-servidor Express para gerenciar APIs locais. Você pode ler e estender os endpoints acessando o arquivo <code className="text-zinc-300 bg-zinc-950 px-1 rounded">server.js</code> tabulado ao lado.
                </p>
              </div>

              <div className="bg-zinc-950 border border-zinc-850 rounded p-3 space-y-1 text-[11px] leading-snug">
                <p className="text-zinc-500">[SYSTEM] Inicializando Node.js v20.10.0...</p>
                <p className="text-zinc-500">[SYSTEM] Instalando dependências em pacotes...</p>
                <p className="text-emerald-400">[SUCCESS] Express montado com sucesso na porta 4000.</p>
                <p className="text-zinc-400">[API] GET /api/stats - 200 OK</p>
                <p className="text-zinc-400">[API] GET /api/data - 200 OK</p>
                <p className="text-zinc-500">[SUCCESS] Conexão remota estabelecida. Escuta online ativada.</p>
              </div>
            </div>

            <div className="mt-4 p-3 bg-rose-500/5 border border-rose-500/10 rounded-xl flex items-center justify-between text-[11px]">
              <span className="text-zinc-400">Deseja disponibilizar este microsserviço globalmente?</span>
              <span className="text-rose-400 font-bold uppercase tracking-wider">Hospedagem inclusa</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
