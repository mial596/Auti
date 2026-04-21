import React, { useState } from "react";
import { User } from "../types";
import { Card } from "./ui/card";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Trash2, UserPlus, X } from "lucide-react";

export function CaregiverSettings({ user, onChange, onClose }: { user: User, onChange: (u: User) => void, onClose: () => void }) {
  const [newCaregiver, setNewCaregiver] = useState("");
  const [loading, setLoading] = useState(false);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCaregiver.trim()) return;
    
    setLoading(true);
    try {
      const resp = await fetch("/api/users/caregivers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: user.username,
          approvedCaregivers: [...user.approvedCaregivers, newCaregiver.trim().toLowerCase()]
        })
      });
      const updatedUser = await resp.json();
      onChange({ ...user, approvedCaregivers: updatedUser.approvedCaregivers });
      setNewCaregiver("");
    } catch (e) {
      console.error(e);
      alert("Error al añadir");
    } finally {
      setLoading(false);
    }
  };

  const handleRemove = async (cgv: string) => {
    setLoading(true);
    try {
      const newList = user.approvedCaregivers.filter(c => c !== cgv);
      const resp = await fetch("/api/users/caregivers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: user.username,
          approvedCaregivers: newList
        })
      });
      const updatedUser = await resp.json();
      onChange({ ...user, approvedCaregivers: updatedUser.approvedCaregivers });
    } catch (e) {
      console.error(e);
      alert("Error al borrar");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
      <Card className="w-full max-w-md p-6 bg-white animate-in zoom-in-95 duration-200">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-bold text-slate-800">Cuidadores Autorizados</h2>
          <button onClick={onClose} className="p-2 bg-slate-100 rounded-full text-slate-500 hover:bg-slate-200"><X className="w-4 h-4" /></button>
        </div>
        
        <p className="text-sm text-slate-600 mb-6">
          Añade manualmente los *nombres de usuario* de las personas en las que confías. Ellos solo podrán acceder a tus estadísticas y notas compartidas si están en esta lista.
        </p>

        <ul className="mb-6 space-y-3">
          {user.approvedCaregivers?.length === 0 ? (
            <li className="text-sm text-slate-400 text-center py-4 bg-slate-50 rounded-xl">No has añadido a nadie todavía.</li>
          ) : (
            user.approvedCaregivers?.map(cgv => (
              <li key={cgv} className="flex justify-between items-center p-3 px-4 bg-orange-50 border border-orange-100 rounded-xl">
                <span className="font-semibold text-orange-900">@{cgv}</span>
                <button disabled={loading} onClick={() => handleRemove(cgv)} className="text-orange-500 hover:text-orange-700 bg-white p-1.5 rounded-lg shadow-sm">
                  <Trash2 className="w-4 h-4" />
                </button>
              </li>
            ))
          )}
        </ul>

        <form onSubmit={handleAdd} className="flex gap-2">
          <div className="flex-1">
            <Input 
              placeholder="Username del cuidador..."
              value={newCaregiver}
              onChange={e => setNewCaregiver(e.target.value)}
            />
          </div>
          <Button disabled={loading} type="submit" variant="secondary" className="px-4">
            Añadir <UserPlus className="w-4 h-4 ml-2" />
          </Button>
        </form>

      </Card>
    </div>
  )
}
