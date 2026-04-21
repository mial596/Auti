import React, { useState, useEffect } from "react";
import { PointTransaction } from "../types";
import { Card } from "./ui/card";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";

export function PointHistory({ username }: { username: string }) {
  const [history, setHistory] = useState<PointTransaction[]>([]);
  
  useEffect(() => {
    fetch(`/api/users/${username}/point-history`)
      .then(res => res.json())
      .then(data => setHistory(data))
      .catch(console.error);
  }, [username]);

  return (
    <div className="space-y-3 mt-6 border-t border-slate-100 pt-6">
      <h3 className="font-bold text-slate-800">Historial de Puntos de @{username}</h3>
      {history.length === 0 ? (
        <p className="text-sm text-slate-500">Aún no hay movimientos.</p>
      ) : (
        history.map(t => (
          <Card key={t.id} className="p-3 flex justify-between items-center text-sm border-slate-100/50 shadow-none bg-slate-50">
             <div className="flex flex-col">
               <span className="font-semibold text-slate-700">{t.reason}</span>
               <span className="text-xs text-slate-400">{format(new Date(t.createdAt), "dd MMM yyyy, HH:mm", {locale: es})}</span>
             </div>
             <div className={`font-bold flex items-center gap-1 ${t.amount > 0 ? 'text-green-600' : 'text-red-500'}`}>
                {t.amount > 0 ? <ArrowUpRight className="w-4 h-4" /> : <ArrowDownRight className="w-4 h-4" />}
                {Math.abs(t.amount)} pts
             </div>
          </Card>
        ))
      )}
    </div>
  );
}
