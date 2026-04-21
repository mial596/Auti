import React, { useState, useEffect } from "react";
import { Incident, Note, User as UserType } from "../types";
import { Analytics } from "./Analytics";
import { Card } from "./ui/card";
import { Button } from "./ui/button";
import { format, parseISO } from "date-fns";
import { es } from "date-fns/locale";
import confetti from "canvas-confetti";

export function CaregiverDashboard({ 
  caregiverUser, 
  setCaregiverUser, 
  incidents, 
  notes, 
  updateNote 
}: { 
  caregiverUser: UserType; 
  setCaregiverUser: (u: UserType) => void; 
  incidents: Incident[]; 
  notes: Note[];
  updateNote: (n: Note) => void;
}) {
  const [tab, setTab] = useState<"overview" | "notes">("overview");

  const sharedNotes = notes.filter(n => n.isShared).sort((a, b) => b.createdAt - a.createdAt);

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex p-1 bg-slate-200/50 rounded-2xl mb-6">
        <button
          onClick={() => setTab("overview")}
          className={`flex-1 py-2 px-4 rounded-xl text-sm font-bold transition-colors ${tab === "overview" ? "bg-white text-orange-600 shadow-sm" : "text-slate-500 hover:text-slate-700"}`}
        >
          Resumen General
        </button>
        <button
          onClick={() => setTab("notes")}
          className={`flex-1 py-2 px-4 rounded-xl text-sm font-bold transition-colors ${tab === "notes" ? "bg-white text-orange-600 shadow-sm" : "text-slate-500 hover:text-slate-700"}`}
        >
          Notas Compartidas ({sharedNotes.length})
        </button>
      </div>

      {tab === "overview" && (
        <div className="space-y-6">
          <div className="bg-orange-50 text-orange-800 p-4 rounded-2xl text-sm leading-relaxed">
            <span className="font-bold">Modo Cuidador:</span> Aquí puedes ver el análisis de las últimas incidencias registradas y estar al tanto de las anotaciones que decidan compartir contigo de forma temporal.
          </div>
          <Analytics incidents={incidents} />
        </div>
      )}

      {tab === "notes" && (
        <div className="grid gap-4">
          {sharedNotes.map(note => (
            <DynamicNoteReader 
              key={note.id} 
              note={note} 
              caregiverUser={caregiverUser}
              setCaregiverUser={setCaregiverUser}
              updateNote={updateNote}
            />
          ))}
          {sharedNotes.length === 0 && (
            <div className="text-center p-8 text-slate-400 mt-10">
              Aún no han compartido notas contigo.
            </div>
          )}
        </div>
      )}
    </div>
  )
}

function DynamicNoteReader({ 
  note, 
  caregiverUser, 
  setCaregiverUser, 
  updateNote 
}: { 
  note: Note; 
  caregiverUser: UserType; 
  setCaregiverUser: (u: UserType) => void;
  updateNote: (n: Note) => void;
}) {
  const isReadByMe = note.readBy && note.readBy.includes(caregiverUser.username);
  const [isReading, setIsReading] = useState(false);
  const [progress, setProgress] = useState(0);

  const calculateRequiredTime = () => {
    const textLen = note.content ? note.content.length : 0;
    // 10 base seconds + 0.05 seconds per character. Capped between 10s and 45s.
    const timeMs = 10000 + (textLen * 50);
    return Math.min(Math.max(timeMs, 10000), 45000);
  };

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isReading && !isReadByMe) {
      const totalTimeMs = calculateRequiredTime();
      const updateIntervalMs = 100;
      const progressPerTick = (updateIntervalMs / totalTimeMs) * 100;

      interval = setInterval(() => {
        setProgress(prev => {
          const next = prev + progressPerTick;
          if (next >= 100) {
            clearInterval(interval);
            handleMarkAsRead();
            return 100;
          }
          return next;
        });
      }, updateIntervalMs);
    }
    return () => clearInterval(interval);
  }, [isReading, isReadByMe]);

  const handleMarkAsRead = async () => {
    try {
      const res = await fetch(`/api/notes/${note.id}/read`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ caregiverId: caregiverUser.username })
      });
      const data = await res.json();
      if (data.success) {
        if (data.pointsEarned > 0) {
          confetti({ particleCount: 150, spread: 70, origin: { y: 0.6 }});
          setCaregiverUser({ ...caregiverUser, points: caregiverUser.points! + data.pointsEarned });
        }
        updateNote(data.note);
      }
    } catch (e) {
      console.error(e);
    }
  };

  if (!isReadByMe && !isReading) {
    return (
      <Card className="p-5 border-orange-200 bg-orange-50/30 shadow-sm flex flex-col items-center justify-center text-center space-y-3">
         <span className="text-sm font-bold text-orange-600">
            Nueva nota del {format(parseISO(note.date), "dd/MM/yyyy")}
         </span>
         {(note.pointsOffered ?? 0) > 0 && (
            <span className="text-xs bg-orange-200 text-orange-800 px-3 py-1 rounded-full font-bold shadow-sm">
               🎁 {note.pointsOffered} pts de recompensa por leerla
            </span>
         )}
         <Button onClick={() => setIsReading(true)} className="bg-orange-500 hover:bg-orange-600 w-full max-w-xs mt-2">
           Abrir y Leer
         </Button>
      </Card>
    );
  }

  return (
    <Card className={`p-5 shadow-sm transition-all duration-500 ${isReadByMe ? 'border-green-200 bg-white' : 'border-orange-300 bg-orange-50'}`}>
      <div className="flex justify-between items-center mb-3">
        <span className="text-xs font-bold text-slate-500">
          {format(parseISO(note.date), "dd/MM/yyyy")}
        </span>
        {isReadByMe ? (
          <span className="text-[10px] font-bold uppercase tracking-wider text-green-700 bg-green-100 px-2 py-0.5 rounded-full">
            Leída ✓
          </span>
        ) : (
          <span className="text-[10px] font-bold uppercase tracking-wider text-orange-600 bg-orange-100 px-2 py-0.5 rounded-full">
            Leyendo...
          </span>
        )}
      </div>
      
      {note.images && note.images.length > 0 && (
        <div className="mb-4 flex gap-2 overflow-x-auto pb-2">
          {note.images.map((img, idx) => (
            <img key={idx} src={img} alt={`Adjunto ${idx}`} className="h-48 w-48 flex-shrink-0 rounded-xl border border-slate-100 shadow-sm object-cover" />
          ))}
        </div>
      )}
      {note.image && !note.images?.length && (
        <div className="mb-4">
          <img src={note.image} alt="Nota adjunta" className="max-h-64 rounded-xl border border-slate-100 shadow-sm w-full object-cover" />
        </div>
      )}
      
      {note.content && (
        <p className="text-slate-800 whitespace-pre-wrap">{note.content}</p>
      )}

      {isReading && !isReadByMe && (
        <div className="mt-6 pt-4 border-t border-orange-200/50 w-full flex flex-col gap-2">
          <div className="flex justify-between text-[10px] text-orange-600 font-bold uppercase">
             <span>Progreso de lectura</span>
             <span>{Math.floor(progress)}%</span>
          </div>
          <div className="w-full h-2 bg-orange-200 rounded-full overflow-hidden">
             <div className="h-full bg-orange-500 transition-all duration-100 ease-linear" style={{ width: `${progress}%` }} />
          </div>
          <p className="text-xs text-orange-700/80 text-center mt-1">Reclamando puntos automáticamente al finalizar...</p>
        </div>
      )}
    </Card>
  );
}
