import React, { useState } from "react";
import { Card } from "./ui/card";
import { Button } from "./ui/button";
import { Input, Textarea } from "./ui/input";
import { Label } from "./ui/label";
import { Incident, Note } from "../types";
import { generateId } from "../lib/utils";
import { format } from "date-fns";
import { motion, AnimatePresence } from "motion/react";
import { ImagePlus, X } from "lucide-react";

import confetti from "canvas-confetti";

export function CreateEntry({ 
  user,
  onAddIncident, 
  onAddNote 
}: { 
  user: User;
  onAddIncident: (inc: Incident) => void;
  onAddNote: (note: Note) => void;
}) {
  const [tab, setTab] = useState<"incident" | "note">("incident");

  return (
    <div className="space-y-6">
      <div className="flex p-1 bg-slate-200/50 rounded-2xl">
        <button
          onClick={() => setTab("incident")}
          className={`flex-1 py-2 px-4 rounded-xl text-sm font-bold transition-colors ${tab === "incident" ? "bg-white text-primary-600 shadow-sm" : "text-slate-500 hover:text-slate-700"}`}
        >
          Incidencia (o Registro)
        </button>
        <button
          onClick={() => setTab("note")}
          className={`flex-1 py-2 px-4 rounded-xl text-sm font-bold transition-colors ${tab === "note" ? "bg-white text-orange-600 shadow-sm" : "text-slate-500 hover:text-slate-700"}`}
        >
          Nota Diaria
        </button>
      </div>

      <AnimatePresence mode="wait">
        {tab === "incident" ? (
          <motion.div key="incident" initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 10 }}>
            <IncidentForm onSubmit={onAddIncident} />
          </motion.div>
        ) : (
          <motion.div key="note" initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 10 }}>
            <NoteForm onSubmit={onAddNote} userPoints={user.points} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function IncidentForm({ onSubmit }: { onSubmit: (inc: Incident) => void }) {
  const [date, setDate] = useState(format(new Date(), "yyyy-MM-dd"));
  const [time, setTime] = useState(format(new Date(), "HH:mm"));
  const [situation, setSituation] = useState("");
  const [intensity, setIntensity] = useState(5);
  const [location, setLocation] = useState("");
  const [activity, setActivity] = useState("");
  const [duration, setDuration] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Si is intensidad 0, we can ignore location/activity/duration and submit defaults
    if (!situation) return;
    if (intensity > 0 && (!location || !duration)) return;

    onSubmit({
      id: generateId(),
      userId: "", // Overridden by App
      date,
      time,
      situation,
      intensity,
      location: intensity === 0 ? "Momentos Positivos" : location,
      activity: intensity === 0 ? "Bienestar" : activity,
      duration: intensity === 0 ? 0 : (parseInt(duration) || 0),
      createdAt: Date.now(),
    });

    if (intensity === 0) {
      confetti({
        particleCount: 150,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#22c55e', '#ffffff', '#10b981']
      });
      alert("¡Qué bien! Registro positivo guardado con éxito. 🎉 (+30pt)");
    } else {
      alert("¡Registro guardado con éxito! (+10pt)");
    }

    setSituation("");
    setLocation("");
    setActivity("");
    setDuration("");
    setIntensity(5);
  };

  return (
    <Card className="p-4 sm:p-6 bg-white shadow-sm border-slate-100">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label>Día</Label>
            <Input type="date" required value={date} onChange={e => setDate(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label>Hora</Label>
            <Input type="time" required value={time} onChange={e => setTime(e.target.value)} />
          </div>
        </div>

        <div className="space-y-2">
          <Label>Situación, Síntoma o Contexto</Label>
          <Input placeholder={intensity === 0 ? "Ej. Un rato tranquilo, una victoria..." : "¿Qué ocurre o cómo estás?"} required value={situation} onChange={e => setSituation(e.target.value)} />
        </div>

        <div className="space-y-2 pt-2 pb-2">
          <div className="flex justify-between items-start mb-2 flex-col sm:flex-row gap-1">
            <Label className="flex items-center">
              Intensidad: <span className={`ml-2 text-lg font-bold ${intensity === 0 ? "text-green-500" : "text-primary-600"}`}>{intensity}</span>
              <span className="ml-2 font-normal text-slate-500 text-xs sm:text-sm">
                {intensity === 0 
                  ? "— ¡Estoy genial! Todo bien." 
                  : intensity <= 3 
                    ? "— Molestia leve / Controlada" 
                    : intensity <= 7 
                      ? "— Intensidad moderada" 
                      : "— Alta intensidad / Crisis"}
              </span>
            </Label>
          </div>
          <input 
            type="range" 
            min="0" max="10" 
            value={intensity} 
            onChange={e => setIntensity(parseInt(e.target.value))}
            className={`w-full h-2 rounded-lg appearance-none cursor-pointer focus:outline-none focus:ring-2 focus:ring-offset-1 ${intensity === 0 ? "bg-green-100 accent-green-500" : "bg-slate-200 accent-primary-500"}`}
          />
          <div className="flex justify-between text-xs text-slate-400 mt-1">
            <span>0 (Positivo)</span>
            <span>10 (Crisis)</span>
          </div>
        </div>

        {intensity > 0 && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="space-y-4">
            <div className="space-y-2">
              <Label>¿Dónde estoy?</Label>
              <Input placeholder="Ej. En casa, supermercado..." required={intensity > 0} value={location} onChange={e => setLocation(e.target.value)} />
            </div>

            <div className="space-y-2">
              <Label>¿Qué hago?</Label>
              <Input placeholder="Ej. Comiendo, descansando..." required={intensity > 0} value={activity} onChange={e => setActivity(e.target.value)} />
            </div>

            <div className="space-y-2">
              <Label>Duración (en minutos)</Label>
              <Input type="number" min="1" placeholder="Ej. 1" required={intensity > 0} value={duration} onChange={e => setDuration(e.target.value)} />
            </div>
          </motion.div>
        )}

        <Button type="submit" className={`w-full mt-4 ${intensity === 0 ? "bg-green-500 hover:bg-green-600 shadow-green-500/20" : ""}`}>
          {intensity === 0 ? "🎉 Guardar Momento Positivo" : "Guardar Registro"}
        </Button>
      </form>
    </Card>
  )
}

function NoteForm({ onSubmit, userPoints }: { onSubmit: (note: Note) => void, userPoints: number }) {
  const [content, setContent] = useState("");
  const [images, setImages] = useState<string[]>([]);
  const [isShared, setIsShared] = useState(false);
  const [pointsOffered, setPointsOffered] = useState(0);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files) {
      Array.from(files).forEach(file => {
        if (file.size > 8 * 1024 * 1024) { 
          alert(`La imagen ${file.name} es demasiado grande. Elige de menos de 8MB.`);
          return;
        }
        const reader = new FileReader();
        reader.onloadend = () => {
          setImages(prev => [...prev, reader.result as string]);
        };
        reader.readAsDataURL(file); 
      });
    }
  };

  const removeImage = (idx: number) => {
    setImages(prev => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim() && images.length === 0) {
      alert("Por favor, añade texto o una imagen.");
      return;
    }

    if (pointsOffered > userPoints) {
      alert("No puedes ofrecer más puntos de los que tienes.");
      return;
    }

    onSubmit({
      id: generateId(),
      userId: "",
      date: format(new Date(), "yyyy-MM-dd"),
      content,
      images,
      isShared,
      pointsOffered: isShared ? pointsOffered : 0,
      readBy: [],
      createdAt: Date.now(),
    });

    setContent("");
    setImages([]);
    setIsShared(false);
    setPointsOffered(0);
    alert("¡Nota guardada!");
  };

  return (
    <Card className="p-4 sm:p-6 border-orange-100 shadow-sm">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-2">
          <Label>Escribe cómo te ha ido el día o algo importante</Label>
          <Textarea 
            placeholder="Hoy me he sentido..." 
            value={content} 
            onChange={e => setContent(e.target.value)} 
          />
        </div>

        <div className="space-y-2">
          <Label className="flex items-center gap-2 cursor-pointer bg-slate-50 border-2 border-dashed border-slate-200 p-4 rounded-2xl hover:bg-slate-100 transition-colors text-slate-600 justify-center">
            <ImagePlus className="w-5 h-5" />
            <span>Adjuntar fotos (Opcional)</span>
            <input type="file" accept="image/*" multiple className="hidden" onChange={handleImageChange} />
          </Label>
          
          {images.length > 0 && (
            <div className="flex gap-2 overflow-x-auto mt-3 pb-2">
              {images.map((img, idx) => (
                <div key={idx} className="relative inline-block w-48 shrink-0">
                  <img src={img} alt="Vista previa" className="h-48 w-full object-cover rounded-xl shadow-sm border border-slate-200" />
                  <button 
                    type="button" 
                    onClick={() => removeImage(idx)}
                    className="absolute top-2 right-2 bg-red-500 text-white p-1 rounded-full shadow-md hover:bg-red-600 transition-colors"
                    title="Quitar imagen"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <label className="flex items-center gap-3 p-4 bg-orange-50 rounded-2xl cursor-pointer hover:bg-orange-100/50 transition-colors mt-4 border border-orange-100/50">
          <input 
            type="checkbox" 
            checked={isShared} 
            onChange={e => setIsShared(e.target.checked)}
            className="w-5 h-5 rounded text-orange-500 focus:ring-orange-500 accent-orange-500"
          />
          <div className="flex flex-col">
            <span className="font-semibold text-orange-900 text-sm">Compartir con Cuidador</span>
            <span className="text-xs text-orange-600/80">Si lo marcas, tu amigo/cuidador podrá leerla y ver la foto.</span>
          </div>
        </label>

        {isShared && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="p-4 bg-primary-50 rounded-2xl border border-primary-100">
             <Label className="text-primary-800">Ofrecer recompensa (Opcional)</Label>
             <p className="text-xs text-primary-600/80 mb-2 font-medium">Puedes gastar tus puntos actuales para que tu cuidador los gane por leerte. (Tienes {userPoints} pts)</p>
             <Input 
               type="number" 
               max={userPoints} 
               min={0} 
               value={pointsOffered === 0 ? '' : pointsOffered} 
               placeholder="Ej: 10"
               onChange={e => setPointsOffered(Number(e.target.value))} 
             />
          </motion.div>
        )}

        <Button type="submit" className="w-full mt-2 bg-orange-500 hover:bg-orange-600 shadow-orange-500/20">
          Guardar Nota
        </Button>
      </form>
    </Card>
  )
}
