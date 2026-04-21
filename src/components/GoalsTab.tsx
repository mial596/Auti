import React, { useState, useEffect } from "react";
import { Goal } from "../types";
import { Card } from "./ui/card";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Check, Clock, XCircle, Star, Sparkles } from "lucide-react";
import confetti from "canvas-confetti";
import { PointHistory } from "./PointHistory";

export function GoalsTab({ currentUser, caregiverId, role }: { currentUser: string, caregiverId?: string, role: "autistic" | "caregiver" }) {
  const [goals, setGoals] = useState<Goal[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Caregiver form state
  const [title, setTitle] = useState("");
  const [pointsReward, setPointsReward] = useState(10);
  
  const fetchGoals = async () => {
    try {
      const targetUser = role === "autistic" ? currentUser : caregiverId;
      const res = await fetch(`/api/goals/${targetUser}`);
      const data = await res.json();
      setGoals(data);
    } catch(e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchGoals();
  }, [currentUser, caregiverId]);

  const updateGoalStatus = async (id: string, status: string) => {
    const res = await fetch(`/api/goals/${id}/status`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status })
    });
    if (res.ok) {
      if (status === 'approved' && role === 'caregiver') {
        confetti({ particleCount: 100, spread: 70, origin: { y: 0.6 }});
      } else if (status === 'completed' && role === 'autistic') {
        confetti({ particleCount: 50, spread: 60, origin: { y: 0.8 }, colors: ['#ffb84d']});
      }
      fetchGoals(); // refresh
    }
  };

  const createGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || pointsReward <= 0) return;
    
    // Note: the backend verifies if the caregiver has enough points
    const res = await fetch('/api/goals', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: Array.from({length: 16}, () => Math.random().toString(36)[2]).join(''),
        patientId: currentUser,
        caregiverId: caregiverId,
        title,
        pointsReward,
        status: 'pending',
        createdAt: Date.now()
      })
    });
    
    if (!res.ok) {
      const data = await res.json();
      alert(data.error || "No se ha podido crear el objetivo. Comprueba tus puntos.");
    } else {
      setTitle("");
      setPointsReward(10);
      fetchGoals();
    }
  }

  return (
    <div className="space-y-6">
      {role === "caregiver" && (
        <Card className="p-4 sm:p-6 border-blue-100 shadow-sm bg-blue-50/50">
          <h3 className="font-bold text-lg mb-4 text-blue-900 flex items-center gap-2">
            <Sparkles className="w-5 h-5" /> 
            Proponer Nuevo Objetivo
          </h3>
          <p className="text-xs text-blue-700 mb-4">
            Ofrece tus puntos a @{currentUser} para que intente cumplir un objetivo. Los puntos se te restarán automáticamente ahora y le llegarán a él cuando apruebes que lo ha completado.
          </p>
          <form onSubmit={createGoal} className="space-y-3">
             <div className="space-y-1.5">
               <Label>Descripción del objetivo</Label>
               <Input value={title} onChange={e => setTitle(e.target.value)} placeholder="Ej: Recoger la habitación hoy" required />
             </div>
             <div className="space-y-1.5">
               <Label>Puntos de recompensa que ofreces</Label>
               <Input type="number" min={1} value={pointsReward} onChange={e => setPointsReward(Number(e.target.value))} required />
             </div>
             <Button type="submit" className="w-full bg-blue-600 hover:bg-blue-700">Fijar Objetivo</Button>
          </form>
        </Card>
      )}

      <div className="space-y-4">
        <h3 className="font-bold text-lg text-slate-800 border-b pb-2 border-slate-100">
          Objetivos Pendientes / Historial
        </h3>
        
        {loading ? (
             <p className="text-slate-400 text-sm">Cargando...</p>
        ) : goals.length === 0 ? (
             <p className="text-slate-500 text-sm bg-slate-50 p-4 rounded-xl">No hay ningún objetivo fijado todavía.</p>
        ) : (
          goals.map(g => (
            <Card key={g.id} className="p-4 border-slate-200">
              <div className="flex justify-between items-start mb-2">
                <span className="font-bold text-slate-800">{g.title}</span>
                <span className="text-xs bg-orange-100 text-orange-700 font-bold px-2 py-1 rounded-full whitespace-nowrap">
                   🎁 {g.pointsReward} pts
                </span>
              </div>
              <p className="text-xs text-slate-500 mb-3 block">
                 Por @{g.caregiverId} para @{g.patientId}
              </p>
              
              {/* STATUS Logic */}
              {g.status === 'pending' && role === 'autistic' && (
                <div className="mt-2">
                   <Button onClick={() => updateGoalStatus(g.id, 'completed')} size="sm" className="w-full bg-primary-600 hover:bg-primary-700 text-xs">
                     ¡Lo he hecho!
                   </Button>
                </div>
              )}
              {g.status === 'pending' && role === 'caregiver' && (
                <div className="mt-2 flex items-center text-xs text-slate-500 gap-1 bg-slate-50 p-2 rounded-lg">
                  <Clock className="w-4 h-4" /> Esperando a que lo haga...
                </div>
              )}
              
              {g.status === 'completed' && role === 'autistic' && (
                <div className="mt-2 flex items-center text-xs text-orange-600 gap-1 bg-orange-50 p-2 rounded-lg border border-orange-100">
                  <Clock className="w-4 h-4" /> Solicitado. Evaluando...
                </div>
              )}
              {g.status === 'completed' && role === 'caregiver' && (
                 <div className="mt-3 space-y-2 border-t pt-3 border-orange-100">
                    <p className="text-xs font-semibold text-orange-800 mb-2">@{g.patientId} dice que lo ha completado. ¿Es cierto?</p>
                    <div className="flex gap-2">
                      <Button onClick={() => updateGoalStatus(g.id, 'approved')} size="sm" className="flex-1 bg-green-600 hover:bg-green-700">
                        Aprobar y Pagar
                      </Button>
                      <Button onClick={() => updateGoalStatus(g.id, 'rejected')} size="sm" className="flex-1 bg-red-100 text-red-700 hover:bg-red-200" variant="outline">
                        Rechazar (Reembolsar)
                      </Button>
                    </div>
                 </div>
              )}
              
              {g.status === 'approved' && (
                 <div className="mt-2 flex items-center text-xs text-green-600 gap-1 bg-green-50 p-2 rounded-lg">
                   <Check className="w-4 h-4" /> ¡Aprobado y Recompensado!
                 </div>
              )}
              {g.status === 'rejected' && (
                 <div className="mt-2 flex items-center text-xs text-red-600 gap-1 bg-red-50 p-2 rounded-lg">
                   <XCircle className="w-4 h-4" /> Rechazado
                 </div>
              )}
            </Card>
          ))
        )}
      </div>

      <PointHistory username={role === 'autistic' ? currentUser : caregiverId!} />
    </div>
  )
}
