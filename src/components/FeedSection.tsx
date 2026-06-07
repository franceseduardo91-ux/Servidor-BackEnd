import React, { useState } from "react";
import { Project } from "../types";
import { Heart, Search, Trophy, Download, Code, Calendar, Terminal, ExternalLink, Flame } from "lucide-react";

interface FeedSectionProps {
  projects: Project[];
  currentUserEmail: string;
  onLike: (projectId: string) => void;
  onSelectProject: (project: Project) => void;
}

export function FeedSection({ projects, currentUserEmail, onLike, onSelectProject }: FeedSectionProps) {
  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState<"all" | "popular">("all");

  const filteredProjects = projects.filter((p) => {
    const matchesSearch =
      p.title.toLowerCase().includes(search.toLowerCase()) ||
      p.description.toLowerCase().includes(search.toLowerCase()) ||
      p.prompt.toLowerCase().includes(search.toLowerCase());
    return matchesSearch;
  });

  const sortedProjects = [...filteredProjects].sort((a, b) => {
    if (filterType === "popular") {
      return (b.likesCount || 0) - (a.likesCount || 0);
    }
    // Newest first
    const dateA = new Date(a.publishedAt || a.createdAt);
    const dateB = new Date(b.publishedAt || b.createdAt);
    return dateB.getTime() - dateA.getTime();
  });

  const hasAlreadyLiked = (project: Project) => {
    return project.likedBy?.includes(currentUserEmail) || false;
  };

  return (
    <div className="space-y-6">
      {/* Search and Navigation filters */}
      <div className="flex flex-col md:flex-row gap-4 items-center justify-between p-4 bg-zinc-900 border border-zinc-800 rounded-2xl">
        <div className="w-full md:w-96 relative">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar WebPWAs, servidores sustentáveis ou prompts..."
            className="w-full py-2.5 pl-10 pr-4 bg-zinc-950 border border-zinc-800 rounded-xl focus:border-pink-500 focus:outline-none text-xs font-sans text-zinc-300 placeholder-zinc-500 transition"
          />
          <Search className="absolute left-3.5 top-3 text-zinc-500" size={14} />
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[10px] text-zinc-500 uppercase font-bold tracking-wider font-mono mr-2">Filtro:</span>
          <button
            onClick={() => setFilterType("all")}
            className={`px-3 py-1.5 rounded-lg text-xs font-mono font-medium transition ${
              filterType === "all" ? "bg-pink-600 text-white shadow-lg shadow-pink-950/20" : "bg-zinc-950 text-zinc-400 border border-zinc-850 hover:text-white"
            }`}
          >
            🔥 RECENTES
          </button>
          <button
            onClick={() => setFilterType("popular")}
            className={`px-3 py-1.5 rounded-lg text-xs font-mono font-medium transition ${
              filterType === "popular" ? "bg-pink-600 text-white shadow-lg shadow-pink-950/20" : "bg-zinc-950 text-zinc-400 border border-zinc-850 hover:text-white"
            }`}
          >
            🏆 MAIS CURTIDOS
          </button>
        </div>
      </div>

      {sortedProjects.length === 0 ? (
        <div className="text-center py-16 border-2 border-dashed border-zinc-800 rounded-3xl space-y-4">
          <div className="w-16 h-16 bg-zinc-900 border border-zinc-800 rounded-full mx-auto flex items-center justify-center">
            <Search className="text-zinc-600" size={24} />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-zinc-400 uppercase tracking-widest font-mono">Nenhum projeto publicado ainda</h3>
            <p className="text-xs text-zinc-500 mt-1">Seja o primeiro a publicar o seu projeto para ver arquivos e feedback!</p>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {sortedProjects.map((project) => {
            const isSeed = project.id.startsWith("seed-");
            const liked = hasAlreadyLiked(project);

            return (
              <div
                key={project.id}
                className="bg-zinc-900 border border-zinc-800 hover:border-pink-500/30 rounded-2xl overflow-hidden flex flex-col group transition-all duration-300 shadow-xl hover:shadow-2xl hover:shadow-rose-950/5"
              >
                {/* Visual Header / Avatar Representation */}
                <div className="bg-zinc-950 p-5 border-b border-zinc-800 relative space-y-3">
                  <div className="flex items-start justify-between">
                    <span className="text-[10px] bg-pink-500/10 text-pink-400 border border-pink-500/20 font-bold px-2 py-0.5 rounded-full font-mono uppercase">
                      WebPWA
                    </span>
                    <span className="text-[10px] text-zinc-500 font-mono flex items-center gap-1">
                      <Calendar size={10} />
                      {new Date(project.publishedAt || project.createdAt).toLocaleDateString("pt-BR")}
                    </span>
                  </div>
                  <div>
                    <h3 className="font-sans font-bold text-md text-white group-hover:text-pink-400 transition truncate">
                      {project.title}
                    </h3>
                    <p className="text-zinc-400 text-xs mt-1 line-clamp-2 h-8 font-sans">
                      {project.description}
                    </p>
                  </div>
                </div>

                {/* Body metadata list */}
                <div className="flex-1 p-5 space-y-3.5 bg-zinc-900/40">
                  <div className="text-[10px] text-zinc-500 font-mono space-y-1.5 leading-snug">
                    <span className="block text-zinc-500 text-[9px] uppercase font-bold tracking-wider mb-1">PROMPT DO CRIADOR:</span>
                    <p className="text-zinc-400 italic line-clamp-2 bg-zinc-950 p-2 rounded border border-zinc-850">
                      "{project.prompt}"
                    </p>
                  </div>
                  
                  {/* File structure count indicators */}
                  <div className="flex items-center gap-2">
                    {Object.keys(project.files || {}).slice(0, 4).map((fileKey) => (
                      <span key={fileKey} className="text-[9px] bg-zinc-950 text-zinc-400 px-1.5 py-0.5 rounded border border-zinc-850 font-mono">
                        {fileKey}
                      </span>
                    ))}
                    {(Object.keys(project.files || {}).length > 4) && (
                      <span className="text-[9px] text-zinc-500 font-mono">+{Object.keys(project.files).length - 4}</span>
                    )}
                  </div>
                </div>

                {/* Footer Controls */}
                <div className="bg-zinc-950 px-5 py-3 border-t border-zinc-850 flex items-center justify-between text-xs font-mono">
                  <button
                    onClick={() => onLike(project.id)}
                    className={`flex items-center gap-1.5 font-bold transition px-2.5 py-1 rounded ${
                      liked ? "bg-pink-600/15 text-pink-400 border border-pink-500/20" : "text-zinc-400 hover:text-white"
                    }`}
                  >
                    <Heart size={14} className={liked ? "fill-current" : ""} />
                    <span>{project.likesCount || 0}</span>
                  </button>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => onSelectProject(project)}
                      className="bg-zinc-900 hover:bg-zinc-800 text-zinc-300 hover:text-white border border-zinc-800 font-bold px-3 py-1.5 rounded-lg text-[10px] transition uppercase flex items-center gap-1"
                    >
                      <Code size={11} /> INSPECIONAR / VER
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
