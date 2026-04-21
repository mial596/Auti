import React, { useState } from "react";
import { Incident, Note, User } from "../types";
import { Card } from "./ui/card";
import { Button } from "./ui/button";
import { format, parseISO } from "date-fns";
import { es } from "date-fns/locale";
import { FileText, MapPin, Clock, Activity, Download } from "lucide-react";
import { exportIncidentsToPDF } from "../lib/pdfGenerator";

export function History({ incidents, notes, user }: { incidents: Incident[]; notes: Note[]; user: User }) {
  const [tab, setTab] = useState<"incidents" | "notes">("incidents");

  const sortedIncidents = [...incidents].sort((a, b) => b.createdAt - a.createdAt);
  const sortedNotes = [...notes].sort((a, b) => b.createdAt - a.createdAt);

  return (
    <div className="space-y-6">
      <div className="flex p-1 bg-slate-200/50 rounded-2xl">
        <button
          onClick={() => setTab("incidents")}
          className={`flex-1 py-2 px-4 rounded-xl text-sm font-bold transition-colors ${tab === "incidents" ? "bg-white text-primary-600 shadow-sm" : "text-slate-500 hover:text-slate-700"}`}
        >
          Incidencias
        </button>
        <button
          onClick={() => setTab("notes")}
          className={`flex-1 py-2 px-4 rounded-xl text-sm font-bold transition-colors ${tab === "notes" ? "bg-white text-orange-600 shadow-sm" : "text-slate-500 hover:text-slate-700"}`}
        >
          Notas
        </button>
      </div>

      {tab === "incidents" && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row justify-between items-center bg-primary-50 p-4 rounded-2xl gap-3">
            <span className="text-sm font-medium text-primary-800">
              {incidents.filter(i => i.intensity > 0).length} incidencias, {incidents.filter(i => i.intensity === 0).length} momentos+
            </span>
            <div className="flex gap-2">
              <input type="date" id="pdf-start" className="text-xs p-2 rounded-md border border-primary-200" title="Desde" />
              <input type="date" id="pdf-end" className="text-xs p-2 rounded-md border border-primary-200" title="Hasta" />
              <Button 
                onClick={() => {
                  const start = (document.getElementById('pdf-start') as HTMLInputElement).value;
                  const end = (document.getElementById('pdf-end') as HTMLInputElement).value;
                  exportIncidentsToPDF(incidents, user, start ? new Date(start) : undefined, end ? new Date(end) : undefined);
                }}
                variant="outline"
                className="h-9 px-4 bg-white border-primary-200 text-primary-700 hover:bg-primary-100 hover:border-primary-300"
              >
                <Download className="w-4 h-4 mr-2" /> PDF
              </Button>
            </div>
          </div>

          <div className="grid gap-4">
            {sortedIncidents.map(inc => (
              <Card key={inc.id} className="p-4 sm:p-5 relative overflow-hidden border-slate-100">
                <div 
                  className="absolute left-0 top-0 bottom-0 w-2"
                  style={inc.intensity === 0 ? { backgroundColor: '#22c55e', opacity: 0.8 } : { backgroundColor: `hsl(14, ${inc.intensity * 10}%, ${60 - (inc.intensity * 2)}%)`, opacity: 0.8 }}
                />
                <div className="pl-4">
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      <p className="text-xs font-semibold text-slate-400 mb-1">
                        {format(parseISO(inc.date), "EEEE, d 'de' MMMM yyyy", { locale: es }).toUpperCase()} • {inc.time}
                      </p>
                      <h4 className="text-lg font-bold text-slate-800 leading-tight">{inc.situation}</h4>
                    </div>
                    <div className={`px-3 py-1 rounded-full text-sm font-black whitespace-nowrap ${inc.intensity === 0 ? "bg-green-100 text-green-600" : "bg-slate-100"}`} style={inc.intensity > 0 ? { color: `hsl(14, ${inc.intensity * 10}%, ${50 - (inc.intensity * 2)}%)` } : {}}>
                      {inc.intensity === 0 ? "¡Todo Bien! (0)" : `Int. ${inc.intensity}/10`}
                    </div>
                  </div>
                  
                  <div className="flex flex-wrap gap-3 mt-4 text-sm text-slate-600">
                    <div className="flex items-center gap-1.5 bg-slate-50 px-2 py-1 rounded-lg">
                      <MapPin className="w-4 h-4 text-slate-400" /> {inc.location}
                    </div>
                    <div className="flex items-center gap-1.5 bg-slate-50 px-2 py-1 rounded-lg">
                      <Activity className="w-4 h-4 text-slate-400" /> {inc.activity}
                    </div>
                    <div className="flex items-center gap-1.5 bg-slate-50 px-2 py-1 rounded-lg">
                      <Clock className="w-4 h-4 text-slate-400" /> {inc.duration} min
                    </div>
                  </div>
                </div>
              </Card>
            ))}
            {sortedIncidents.length === 0 && (
              <div className="text-center p-8 text-slate-400">Aún no hay incidencias.</div>
            )}
          </div>
        </div>
      )}

      {tab === "notes" && (
        <div className="grid gap-4">
          {sortedNotes.map(note => (
            <Card key={note.id} className={`p-5 ${note.isShared ? 'border-orange-200 bg-orange-50/30' : 'border-slate-100'}`}>
              <div className="flex justify-between items-center mb-3">
                <span className="text-xs font-bold text-slate-400">
                  {format(parseISO(note.date), "dd/MM/yyyy")}
                </span>
                {note.isShared && (
                  <span className="text-[10px] font-bold uppercase tracking-wider text-orange-600 bg-orange-100 px-2 py-0.5 rounded-full">
                    Compartida
                  </span>
                )}
              </div>
              {note.image && !note.images?.length && (
                <div className="mb-4">
                  <img src={note.image} alt="Nota adjunta" className="max-h-64 rounded-xl border border-slate-100 shadow-sm w-full object-cover" />
                </div>
              )}
              {note.images && note.images.length > 0 && (
                <div className="mb-4 flex gap-2 overflow-x-auto pb-2">
                  {note.images.map((img, idx) => (
                    <img key={idx} src={img} alt={`Adjunto ${idx}`} className="h-48 w-48 flex-shrink-0 rounded-xl border border-slate-100 shadow-sm object-cover" />
                  ))}
                </div>
              )}
              {note.content && (
                <p className="text-slate-700 whitespace-pre-wrap">{note.content}</p>
              )}

              <div className="mt-3 flex gap-2 flex-wrap items-center">
                {(note.pointsOffered ?? 0) > 0 && (
                  <span className="text-[11px] bg-orange-100 text-orange-700 px-2 py-1 rounded-md font-bold">
                    🎁 {note.pointsOffered} pts por leer
                  </span>
                )}
                {note.readBy && note.readBy.length > 0 && note.readBy.map(r => (
                  <span key={r} className="text-[11px] bg-green-100 text-green-700 px-2 py-1 rounded-md font-medium">
                    👀 Leído por @{r}
                  </span>
                ))}
              </div>
              
              {/* Allow editing note if it was created today */}
              {note.date === format(new Date(), "yyyy-MM-dd") && (
                <div className="mt-4 pt-3 border-t border-slate-100">
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    className="text-xs text-orange-600 hover:text-orange-700 hover:bg-orange-50"
                    onClick={async () => {
                      const newContent = prompt("Edita tu nota de hoy:", note.content);
                      if (newContent !== null && newContent.trim() !== note.content) {
                         try {
                           const res = await fetch(`/api/notes/${note.id}`, {
                             method: 'PUT',
                             headers: {'Content-Type': 'application/json'},
                             body: JSON.stringify({ content: newContent })
                           });
                           if (res.ok) {
                             window.location.reload(); // Simple refresh to show updated note
                           }
                         } catch (e) {}
                      }
                    }}
                  >
                    Editar contenido de hoy
                  </Button>
                </div>
              )}
            </Card>
          ))}
          {sortedNotes.length === 0 && (
            <div className="text-center p-8 text-slate-400">Aún no hay notas.</div>
          )}
        </div>
      )}
    </div>
  )
}
