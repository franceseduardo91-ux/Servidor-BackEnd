import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

// Initialize Firebase Client and Firestore Cloud Database
import { initializeApp } from "firebase/app";
import { getFirestore, doc, getDoc, setDoc, getDocs, collection } from "firebase/firestore";
import firebaseConfig from "./firebase-applet-config.json";

const firebaseApp = initializeApp(firebaseConfig);
const firestoreDb = getFirestore(firebaseApp, firebaseConfig.firestoreDatabaseId);

interface User {
  email: string;
  name: string;
  picture: string;
  credits: number;
  lastRegeneration: string; // ISO string
  vipActivated: boolean;
  vipExpires: string | null; // ISO string
  vipCodeUsed: string | null;
  createdAt: string;
}

interface Project {
  id: string;
  title: string;
  description: string;
  prompt: string;
  files: Record<string, string>;
  userId: string;
  userName: string;
  userEmail: string;
  published: boolean;
  publishedAt: string | null;
  createdAt: string;
  likesCount: number;
  likedBy: string[]; // list of user emails
}

// Seed projects for high quality initial show
const seedProjectsStr = JSON.stringify({
  "seed-pwa-1": {
    id: "seed-pwa-1",
    title: "EcoSphere Dashboard",
    description: "Um painel interativo de monitoramento climático e consumo sustentável.",
    prompt: "Crie um painel ecologicamente focado com gráficos de consumo de CO2 e gerenciador de hábitos verdes.",
    files: {
      "index.html": "<!DOCTYPE html>\n<html>\n<head>\n  <meta charset='utf-8'>\n  <meta name='viewport' content='width=device-width, initial-scale=1'>\n  <title>EcoSphere Dashboard</title>\n  <script src='https://cdn.tailwindcss.com'></script>\n</head>\n<body class='bg-zinc-950 text-white font-sans p-6'>\n  <div id='root'></div>\n</body>\n</html>",
      "App.tsx": "export default function App() {\n  return (\n    <div class='max-w-4xl mx-auto space-y-6 bg-zinc-900/60 p-8 rounded-2xl border border-emerald-500/20 shadow-xl shadow-emerald-950/20'>\n      <div class='flex items-center justify-between border-b border-zinc-800 pb-4'>\n        <div>\n          <h1 class='text-2xl font-bold tracking-tight text-emerald-400'>🍀 EcoSphere v1.0</h1>\n          <p class='text-zinc-400 text-sm'>Monitoramento ecológico e pegada de carbono</p>\n        </div>\n        <span class='bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-3 py-1 rounded-full text-xs font-mono'>Conexão Segura</span>\n      </div>\n      \n      <div class='grid grid-cols-1 md:grid-cols-3 gap-4'>\n        <div class='bg-zinc-900 border border-zinc-805 p-4 rounded-xl space-y-2'>\n          <p class='text-xs text-zinc-400 uppercase tracking-wider'>CO₂ Reduzido</p>\n          <p class='text-3xl font-mono font-bold text-emerald-400'>142.8 kg</p>\n          <div class='w-full bg-zinc-800 h-1.5 rounded-full overflow-hidden'><div class='bg-emerald-500 h-full' style='width: 70%;'></div></div>\n        </div>\n        <div class='bg-zinc-900 border border-zinc-800 p-4 rounded-xl space-y-2'>\n          <p class='text-xs text-zinc-400 uppercase tracking-wider'>Energia Solar</p>\n          <p class='text-3xl font-mono font-bold text-yellow-400'>4.5 kWh</p>\n          <div class='w-full bg-zinc-800 h-1.5 rounded-full overflow-hidden'><div class='bg-yellow-500 h-full' style='width: 45%;'></div></div>\n        </div>\n        <div class='bg-zinc-900 border border-zinc-800 p-4 rounded-xl space-y-2'>\n          <p class='text-xs text-zinc-400 uppercase tracking-wider'>Hábito Diário</p>\n          <p class='text-md font-medium text-white'>90% Concluído</p>\n          <span class='inline-block text-xs text-emerald-400 font-mono mt-2 bg-emerald-500/10 px-2 py-0.5 rounded'>Meta Atendida</span>\n        </div>\n      </div>\n    </div>\n  );\n}",
      "index.css": "body {\n  background-color: #09090b;\n}",
      "manifest.json": "{\n  \"name\": \"EcoSphere Dashboard\",\n  \"short_name\": \"EcoSphere\",\n  \"start_url\": \".\",\n  \"display\": \"standalone\",\n  \"background_color\": \"#09090b\",\n  \"theme_color\": \"#10b981\"\n}",
      "server.js": "const express = require('express');\nconst app = express();\nconst PORT = 4000;\n\napp.use(express.json());\n\napp.get('/api/eco/stats', (req, res) => {\n  res.json({ co2SavedKg: 142.8, solarKwh: 4.5, activeTips: ['Use menos plástico!', 'Desligue os aparelhos em standby'] });\n});\n\napp.listen(PORT, () => console.log('EcoServer rodando offline/online na porta ' + PORT));"
    },
    userId: "admin-system",
    userName: "ITS ENGINE SYSTEM",
    userEmail: "franceseduardo91@gmail.com",
    published: true,
    publishedAt: "2026-06-07T12:00:00Z",
    createdAt: "2026-06-07T12:00:00Z",
    likesCount: 5,
    likedBy: []
  },
  "seed-pwa-2": {
    id: "seed-pwa-2",
    title: "Cosmos Crypto Terminal",
    description: "Terminal militar brutalista e painel estático para rastreamento de altcoins.",
    prompt: "Crie um rastreador de portfólio cripto brutalista preto e rosa.",
    files: {
      "index.html": "<!DOCTYPE html>\n<html>\n<head>\n  <meta charset='utf-8'>\n  <meta name='viewport' content='width=device-width, initial-scale=1'>\n  <title>Cosmos Crypto Terminal</title>\n  <script src='https://cdn.tailwindcss.com'></script>\n</head>\n<body class='bg-black text-rose-500 font-mono p-6'>\n  <div id='root'></div>\n</body>\n</html>",
      "App.tsx": "export default function App() {\n  return (\n    <div class='max-w-2xl mx-auto space-y-6 bg-neutral-950 border-2 border-rose-600 p-8 rounded shadow-2xl shadow-rose-950/40'>\n      <div class='flex items-center justify-between border-b-2 border-rose-600 pb-4'>\n        <div>\n          <h1 class='text-2xl font-black uppercase tracking-wider text-white'>▲ COSMOS CRYPTO</h1>\n          <p class='text-xs text-rose-400'>SECURE QUANTUM TERMINAL LOGGED IN</p>\n        </div>\n      </div>\n      \n      <div class='space-y-4'>\n        <div class='flex justify-between border-b border-rose-900 py-2'>\n          <span>BTC / USDT</span>\n          <span class='text-green-500'>+4.82% $69,450.00</span>\n        </div>\n        <div class='flex justify-between border-b border-rose-900 py-2'>\n          <span>ETH / USDT</span>\n          <span class='text-green-500'>+3.15% $3,820.40</span>\n        </div>\n        <div class='flex justify-between border-b border-rose-900 py-2'>\n          <span>ITS / TON</span>\n          <span class='text-rose-400'>+125.00% $45.10</span>\n        </div>\n      </div>\n    </div>\n  );\n}",
      "index.css": "body { background-color: #000; }",
      "manifest.json": "{\n  \"name\": \"Cosmos Crypto Terminal\",\n  \"short_name\": \"CosmosCrypto\",\n  \"start_url\": \".\",\n  \"display\": \"standalone\",\n  \"background_color\": \"#000000\",\n  \"theme_color\": \"#e11d48\"\n}",
      "server.js": "const express = require('express');\nconst app = express();\napp.get('/api/prices', (req, res) => res.json({ status: 'live', ts: Date.now() }));\napp.listen(1337);"
    },
    userId: "admin-system",
    userName: "ITS ENGINE SYSTEM",
    userEmail: "franceseduardo91@gmail.com",
    published: true,
    publishedAt: "2026-06-07T14:40:00Z",
    createdAt: "2026-06-07T14:40:00Z",
    likesCount: 12,
    likedBy: []
  }
});

enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  }
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null, email: string | null = null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: email ? `uid_${email.split("@")[0]}` : null,
      email: email,
      emailVerified: email ? true : null,
      isAnonymous: false,
      tenantId: null,
      providerInfo: email ? [{ providerId: "google.com", email }] : []
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Firestore persistent getters and setters
async function loadUserFromFirestore(email: string): Promise<User | null> {
  const path = `users/${email}`;
  try {
    const docRef = doc(firestoreDb, "users", email);
    const snap = await getDoc(docRef);
    if (snap.exists()) {
      return snap.data() as User;
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path, email);
  }
  return null;
}

async function saveUserToFirestore(email: string, user: User): Promise<void> {
  const path = `users/${email}`;
  try {
    const docRef = doc(firestoreDb, "users", email);
    await setDoc(docRef, user);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path, email);
  }
}

async function loadProjectsFromFirestore(): Promise<Project[]> {
  const path = "projects";
  try {
    const colRef = collection(firestoreDb, "projects");
    const snap = await getDocs(colRef);
    const list: Project[] = [];
    snap.forEach((doc) => {
      list.push(doc.data() as Project);
    });
    return list;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
  return [];
}

async function saveProjectToFirestore(id: string, project: Project): Promise<void> {
  const path = `projects/${id}`;
  try {
    const docRef = doc(firestoreDb, "projects", id);
    await setDoc(docRef, project);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path, project.userEmail);
  }
}

async function seedProjectsIfNeeded() {
  try {
    const colRef = collection(firestoreDb, "projects");
    const snap = await getDocs(colRef).catch(() => null);
    if (!snap || snap.empty) {
      console.log("[ITS DATABASE] Seeding initial showroom projects to Firestore cloud...");
      const seeds: Record<string, Project> = JSON.parse(seedProjectsStr);
      for (const [id, proj] of Object.entries(seeds)) {
        await saveProjectToFirestore(id, proj);
      }
    }
  } catch (e) {
    console.error("Database seed failure: ", e);
  }
}

// Trigger lazy seed configuration
seedProjectsIfNeeded();

app.use(express.json({ limit: '10mb' }));

// Helper to check user limits and perform regeneration
function processUserUpdates(user: User): User {
  const now = new Date();
  const lastRegen = new Date(user.lastRegeneration || user.createdAt);
  
  // Check if 5 days VIP has expired
  if (user.vipActivated && user.vipExpires) {
    const expires = new Date(user.vipExpires);
    if (now > expires) {
      user.vipActivated = false;
      user.vipExpires = null;
    }
  }

  // Handle credits regeneration: 2000 credits every 3 hours
  const diffMs = now.getTime() - lastRegen.getTime();
  const threeHoursMs = 3 * 60 * 60 * 1000;
  
  if (diffMs >= threeHoursMs) {
    const intervalsPassed = Math.floor(diffMs / threeHoursMs);
    const recruitedCredits = intervalsPassed * 2000;
    
    // Update user credits
    user.credits = user.credits + recruitedCredits;
    // Set next anchor timestamp to represent the alignment
    const newRegenTime = new Date(lastRegen.getTime() + intervalsPassed * threeHoursMs);
    user.lastRegeneration = newRegenTime.toISOString();
  }
  
  return user;
}

// Initialize Gemini Client Lazily inside router to fail fast or print diagnostic warnings
let genAiInstance: GoogleGenAI | null = null;
function getGenAI(): GoogleGenAI {
  if (!genAiInstance) {
    const key = process.env.GEMINI_API_KEY;
    if (!key) {
      console.warn("WARNING: GEMINI_API_KEY environment variable is not set!");
    }
    genAiInstance = new GoogleGenAI({
      apiKey: key || "MOCK_KEY",
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
  }
  return genAiInstance;
}

// API Routes
// Sign in or create user
app.post("/api/auth/login", async (req, res) => {
  const { email, name, picture } = req.body;
  if (!email) {
    return res.status(400).json({ error: "E-mail é obrigatório." });
  }

  try {
    let user = await loadUserFromFirestore(email);
    if (!user) {
      // New user gets 5600 credits
      user = {
        email,
        name: name || email.split("@")[0],
        picture: picture || `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(email)}`,
        credits: 5600,
        lastRegeneration: new Date().toISOString(),
        vipActivated: false,
        vipExpires: null,
        vipCodeUsed: null,
        createdAt: new Date().toISOString(),
      };
      await saveUserToFirestore(email, user);
    } else {
      user = processUserUpdates(user);
      await saveUserToFirestore(email, user);
    }
    res.json({ success: true, user });
  } catch (err) {
    res.status(500).json({ error: "Erro de banco de dados" });
  }
});

// Update credits and get user info
app.post("/api/user/status", async (req, res) => {
  const { email } = req.body;
  if (!email) return res.status(400).json({ error: "E-mail é obrigatório" });
  
  try {
    let user = await loadUserFromFirestore(email);
    if (!user) return res.status(404).json({ error: "Usuário não encontrado" });
    
    user = processUserUpdates(user);
    await saveUserToFirestore(email, user);
    res.json({ success: true, user });
  } catch (err) {
    res.status(500).json({ error: "Erro de banco de dados" });
  }
});

// Enter debugging VIP code
app.post("/api/user/debug-code", async (req, res) => {
  const { email, code } = req.body;
  if (!email || !code) return res.status(400).json({ error: "Parâmetros inválidos" });
  
  try {
    let user = await loadUserFromFirestore(email);
    if (!user) return res.status(404).json({ error: "Usuário não encontrado" });
    
    const TARGET_CODE = "ITS-SIN2-EIBS8-WI2S-WIJE8-292N";
    if (code.trim() === TARGET_CODE) {
      const expiresDate = new Date();
      expiresDate.setDate(expiresDate.getDate() + 5); // 5 days from now
      
      user.vipActivated = true;
      user.vipExpires = expiresDate.toISOString();
      user.vipCodeUsed = TARGET_CODE;
      // Set credits to extremely high limit just in case
      user.credits = 9999999;
      
      await saveUserToFirestore(email, user);
      return res.json({ success: true, message: "VIP habilitado com sucesso por 5 dias!", user });
    } else {
      return res.status(400).json({ error: "Código debug de VIP inválido." });
    }
  } catch (err) {
    res.status(500).json({ error: "Erro de banco de dados" });
  }
});

// Get published projects
app.get("/api/projects", async (req, res) => {
  try {
    const list = await loadProjectsFromFirestore();
    const publishedList = list.filter(p => p.published);
    // Sort by publishedAt decending
    publishedList.sort((a, b) => {
      const dateA = new Date(a.publishedAt || a.createdAt);
      const dateB = new Date(b.publishedAt || b.createdAt);
      return dateB.getTime() - dateA.getTime();
    });
    res.json(publishedList);
  } catch (err) {
    res.status(500).json({ error: "Erro de banco de dados" });
  }
});

// Create/Publish a project
app.post("/api/projects/publish", async (req, res) => {
  const { title, description, prompt, files, userEmail, userName, projectId } = req.body;
  if (!userEmail || !title || !files) {
    return res.status(400).json({ error: "Título, conteúdo e dados do autor são obrigatórios." });
  }

  try {
    const activeId = projectId || `proj_${Date.now()}`;
    
    const newProject: Project = {
      id: activeId,
      title,
      description: description || "Aplicativo WebPWA responsivo de alto desempenho.",
      prompt: prompt || "Criado via ITS Preview Web",
      files,
      userId: userEmail,
      userName: userName || userEmail.split("@")[0],
      userEmail,
      published: true,
      publishedAt: new Date().toISOString(),
      createdAt: new Date().toISOString(),
      likesCount: 0,
      likedBy: [],
    };
    
    await saveProjectToFirestore(activeId, newProject);
    res.json({ success: true, project: newProject });
  } catch (err) {
    res.status(500).json({ error: "Erro de banco de dados" });
  }
});

// Likes count setup
app.post("/api/projects/like", async (req, res) => {
  const { projectId, userEmail } = req.body;
  if (!projectId || !userEmail) return res.status(400).json({ error: "Projeto e usuário são necessários" });
  
  try {
    const docRef = doc(firestoreDb, "projects", projectId);
    const snap = await getDoc(docRef);
    if (!snap.exists()) return res.status(404).json({ error: "Projeto não encontrado" });
    
    const project = snap.data() as Project;
    if (!project.likedBy) project.likedBy = [];
    
    const alreadyLiked = project.likedBy.includes(userEmail);
    if (alreadyLiked) {
      // Unlike
      project.likedBy = project.likedBy.filter(e => e !== userEmail);
      project.likesCount = Math.max(0, project.likesCount - 1);
    } else {
      // Like
      project.likedBy.push(userEmail);
      project.likesCount += 1;
    }
    
    await saveProjectToFirestore(projectId, project);
    res.json({ success: true, likesCount: project.likesCount, likedBy: project.likedBy });
  } catch (err) {
    res.status(500).json({ error: "Erro de banco de dados" });
  }
});

// AI preview generator endpoint with server side safety
app.post("/api/ai/preview-web", async (req, res) => {
  const { prompt, userEmail } = req.body;
  if (!prompt || !userEmail) {
    return res.status(400).json({ error: "Prompt e email do usuário são obrigatórios." });
  }

  try {
    let user = await loadUserFromFirestore(userEmail);
    if (!user) return res.status(404).json({ error: "Usuário não registrado." });

    user = processUserUpdates(user);

    // Check if has enough credits (needs 800 credits per generation)
    const cost = 800;
    if (!user.vipActivated && user.credits < cost) {
      return res.status(403).json({ error: `Créditos insuficientes (${user.credits}/${cost}). Aguarde a regeneração ou insira um código debug Vip.` });
    }

    // Deduct credits if not VIP
    if (!user.vipActivated) {
      user.credits = Math.max(0, user.credits - cost);
    }
    await saveUserToFirestore(userEmail, user);

    const ai = getGenAI();
    
    // System instruction details the output rules explicitly
    const systemInstruction = `Você é o modelo de IA especializado da plataforma "ITS Preview Web".
Sua tarefa é criar aplicativos WebPWA e servidores online/offline completos a partir de requisições de usuários.
Você deve retornar unicamente um objeto JSON válido, sem cercas de código markdown adicionais (como \`\`\`json ... \`\`\`), com a estrutura exatamente descrita.

O esquema JSON de retorno é:
{
  "name": "Nome descritivo e cativante em português do WebPWA",
  "description": "Uma curta descrição sobre o que o aplicativo faz",
  "logs": [
    "Analisando...",
    "Criando...",
    "Adicionando...",
    "Criando arquivos...",
    "Criando Servidor BackEnd..."
  ],
  "files": {
    "index.html": "Código HTML completo do WebPWA (pode importar scripts, Tailwind CSS com <script src='https://cdn.tailwindcss.com'></script> ou fontes)",
    "App.tsx": "Código completo do componente funcional principal React em formato JSX/TSX contendo o design visível, interações e dados simulados integrados. Adicione belas animações, cards interativos e estilos fantásticos para fazer jus a um app de alto calibre",
    "index.css": "Estilos CSS adicionais caso necessário",
    "manifest.json": "Arquivo manifest padrão PWA contendo o nome, short_name, cores temáticas, start_url e display standalone configurado",
    "server.js": "Código JavaScript de um servidor de backend offline em Express simples simulado, fornecendo endpoints de mock REST API adequados para o app, com console.log quando inicializado"
  }
}

Garanta que toda a interface criada tenha cores lindas, de acordo com o design requintado escolhido pelo usuário. Crie sempre código limpo, extremamente detalhado e rico em recursos funcionais. Nunca retorne nenhum outro texto explicativo fora do objeto JSON principal.`;

    const chatPrompt = `Crie a aplicação WebPWA para a seguinte entrada de usuário: "${prompt}"`;

    let responseText = "";
    if (!process.env.GEMINI_API_KEY) {
      // Fallback simulating awesome generation if API Key is not set or under test
      console.log("Using Mock generator since GEMINI_API_KEY is not defined");
      await new Promise(r => setTimeout(r, 2000));
      const cleanPromptName = prompt.slice(0, 30);
      const testJson = {
        name: `App de ${cleanPromptName}`,
        description: `Aplicativo PWA sob demanda criado para: "${prompt}"`,
        logs: [
          "Analisando requisitos do usuário...",
          "Criando estrutura de arquivos PWA...",
          "Estruturando index.html responsivo...",
          "Adicionando interatividade no App.tsx com Tailwind...",
          "Criando Servidor de Backend em Express...",
          "WebPWA gerado com sucesso!"
        ],
        files: {
          "index.html": `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${cleanPromptName}</title>
  <script src="https://cdn.tailwindcss.com"></script>
</head>
<body class="bg-zinc-950 text-white font-sans p-6">
  <div id="root"></div>
</body>
</html>`,
          "App.tsx": `export default function App() {
  const [items, setItems] = React.useState([
    { id: 1, text: "Configuração do PWA estabelecida", done: true },
    { id: 2, text: "Servidor de Backend carregado", done: false }
  ]);

  return (
    <div class="max-w-md mx-auto bg-zinc-900 border border-pink-500/20 p-6 rounded-2xl shadow-xl space-y-4">
      <div class="border-b border-zinc-800 pb-3">
        <h1 class="text-xl font-bold bg-gradient-to-r from-pink-500 to-rose-400 bg-clip-text text-transparent">⭐ PWA Customizado</h1>
        <p class="text-xs text-zinc-400">Criado na plataforma ITS Engine AI Studios</p>
      </div>
      <p class="text-sm text-zinc-300">Este é o seu aplicativo gerado para a ideia: <strong>"${prompt}"</strong></p>
      <div class="space-y-2">
        {items.map(item => (
          <div key={item.id} class="flex items-center gap-2 p-2 rounded bg-zinc-805/40 text-xs border border-zinc-800">
            <span class={item.done ? "text-emerald-400" : "text-yellow-400"}>{item.done ? "✓" : "⚡"}</span>
            <span>{item.text}</span>
          </div>
        ))}
      </div>
      <button class="w-full py-2 rounded-lg bg-pink-600 hover:bg-pink-700 active:scale-95 text-xs text-white font-semibold transition" onClick={() => alert('Parabéns pela sua criação!')}>
        Interagir Grátis
      </button>
    </div>
  );
}`,
          "index.css": "body { background-color: #09090b; }",
          "manifest.json": `{\n  "name": "${cleanPromptName}",\n  "short_name": "ITS PWA",\n  "start_url": ".",\n  "display": "standalone",\n  "background_color": "#09090b",\n  "theme_color": "#ec4899"\n}`,
          "server.js": `const express = require('express');\nconst app = express();\napp.use(express.json());\napp.get('/api/data', (req, res) => res.json({ status: 'online' }));\napp.listen(3002);`
        }
      };
      
      return res.json({
        success: true,
        user, // updated credits
        data: testJson
      });
    }

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: chatPrompt,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          required: ["name", "description", "logs", "files"],
          properties: {
            name: { type: Type.STRING },
            description: { type: Type.STRING },
            logs: {
              type: Type.ARRAY,
              items: { type: Type.STRING }
            },
            files: {
              type: Type.OBJECT,
              properties: {
                "index.html": { type: Type.STRING },
                "App.tsx": { type: Type.STRING },
                "index.css": { type: Type.STRING },
                "manifest.json": { type: Type.STRING },
                "server.js": { type: Type.STRING }
              }
            }
          }
        }
      }
    });

    responseText = response.text || "";
    // Clean string response if any markdown ticks snuck in
    const cleanJsonStr = responseText.replace(/^```json/i, "").replace(/```$/, "").trim();
    const resultObj = JSON.parse(cleanJsonStr);

    res.json({
      success: true,
      user,
      data: resultObj
    });

  } catch (error) {
    console.error("AI Generation failed:", error);
    res.status(500).json({ error: "Erro na geração por IA do ITS Preview Web. Tente novamente." });
  }
});

// Serve frontend build files in production or Vite Dev middleware in development
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[ITS ENGINE SERVER] Rodando na porta ${PORT}`);
  });
}

startServer();
