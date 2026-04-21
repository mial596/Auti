import React, { useMemo } from "react";
import { Incident } from "../types";
import { Card } from "./ui/card";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, LineChart, Line, CartesianGrid, PieChart, Pie, Cell } from "recharts";
import { format, parseISO, startOfMonth, endOfMonth, eachDayOfInterval, getDay } from "date-fns";
import { es } from "date-fns/locale";

export function Analytics({ incidents }: { incidents: Incident[] }) {
  const intensityData = useMemo(() => {
    const positives = incidents.filter(i => i.intensity === 0).length;
    const negatives = incidents.filter(i => i.intensity > 0).length;
    return [
      { name: 'Momentos Positivos', value: positives, color: '#22c55e' },
      { name: 'Incidencias', value: negatives, color: '#f43f5e' }
    ];
  }, [incidents]);
  // Aggregate incidents per day in the last 30 days or current month
  const chartData = useMemo(() => {
    const today = new Date();
    const start = startOfMonth(today);
    const end = endOfMonth(today);
    
    const days = eachDayOfInterval({ start, end });
    
    return days.map(day => {
      const dayStr = format(day, "yyyy-MM-dd");
      const dayIncidents = incidents.filter(i => i.date === dayStr && i.intensity > 0);
      const avgIntensity = dayIncidents.length > 0
        ? dayIncidents.reduce((acc, curr) => acc + curr.intensity, 0) / dayIncidents.length
        : 0;

      return {
        name: format(day, "dd MMM", { locale: es }),
        count: dayIncidents.length,
        avgIntensity: parseFloat(avgIntensity.toFixed(1))
      };
    }).filter(d => d.count > 0 || today >= new Date(start.getFullYear(), start.getMonth(), parseInt(d.name.split(' ')[0])));
  }, [incidents]);

  const byWeekDay = useMemo(() => {
    const days = [0,0,0,0,0,0,0]; // Sun to Sat
    incidents.filter(i => i.intensity > 0).forEach(inc => {
      const d = getDay(parseISO(inc.date));
      days[d] += 1;
    });
    return [
      { name: "Lun", count: days[1] },
      { name: "Mar", count: days[2] },
      { name: "Mié", count: days[3] },
      { name: "Jue", count: days[4] },
      { name: "Vie", count: days[5] },
      { name: "Sáb", count: days[6] },
      { name: "Dom", count: days[0] },
    ];
  }, [incidents]);

  const bySymptom = useMemo(() => {
    const symptomsMap: Record<string, { total: number, count: number }> = {};
    incidents.filter(i => i.intensity > 0).forEach(inc => {
      // Normalize slightly by trimming and capitalizing first letter
      const symptom = inc.situation.trim().charAt(0).toUpperCase() + inc.situation.trim().slice(1).toLowerCase();
      if (!symptomsMap[symptom]) {
        symptomsMap[symptom] = { total: 0, count: 0 };
      }
      symptomsMap[symptom].total += inc.intensity;
      symptomsMap[symptom].count += 1;
    });

    return Object.keys(symptomsMap).map(key => ({
      name: key.length > 15 ? key.substring(0, 15) + "..." : key,
      fullName: key,
      avgIntensity: parseFloat((symptomsMap[key].total / symptomsMap[key].count).toFixed(1)),
      count: symptomsMap[key].count
    })).sort((a, b) => b.avgIntensity - a.avgIntensity);
  }, [incidents]);

  if (incidents.length === 0) {
    return <div className="text-center p-8 text-slate-500">No hay suficientes datos para analizar.</div>;
  }

  return (
    <div className="space-y-6">
      <Card className="p-4 sm:p-6">
        <h3 className="font-bold text-lg mb-4 text-slate-800">Intensidad Media por Síntoma / Situación</h3>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={bySymptom} layout="vertical" margin={{ left: 20, right: 20 }}>
              <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#E2E8F0" />
              <XAxis type="number" domain={[0, 10]} fontSize={12} tickLine={false} axisLine={false} />
              <YAxis dataKey="name" type="category" fontSize={12} tickLine={false} axisLine={false} width={100} />
              <Tooltip 
                formatter={(value: number, name: string, props: any) => [`${value}/10 (${props.payload.count} registros)`, "Intensidad Media"]}
                labelFormatter={(label: string, items: any[]) => items[0]?.payload.fullName || label}
                contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
              />
              <Bar dataKey="avgIntensity" name="Intensidad Media" fill="#f43f5e" radius={[0, 4, 4, 0]} barSize={24} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <Card className="p-4 sm:p-6">
        <h3 className="font-bold text-lg mb-4 text-slate-800">Frecuencia e Intensidad (Días)</h3>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
              <XAxis dataKey="name" fontSize={12} tickLine={false} axisLine={false} />
              <YAxis yAxisId="left" fontSize={12} tickLine={false} axisLine={false} allowDecimals={false} />
              <YAxis yAxisId="right" orientation="right" fontSize={12} tickLine={false} axisLine={false} domain={[0, 10]} />
              <Tooltip 
                contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
              />
              <Bar yAxisId="left" dataKey="count" name="Nº Incidencias" fill="#14b8a6" radius={[4, 4, 0, 0]} />
              <Line yAxisId="right" type="monotone" dataKey="avgIntensity" name="Intensidad Media" stroke="#f97316" strokeWidth={3} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <Card className="p-4 sm:p-6">
        <h3 className="font-bold text-lg mb-4 text-slate-800">Días de la semana más frecuentes</h3>
        <div className="h-48">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={byWeekDay}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
              <XAxis dataKey="name" fontSize={12} tickLine={false} axisLine={false} />
              <Tooltip cursor={{fill: '#f1f5f9'}} contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}/>
              <Bar dataKey="count" name="Incidencias" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>
      <Card className="p-4 sm:p-6 lg:col-span-2">
        <h3 className="font-bold text-lg mb-4 text-slate-800">Balance Positivo vs Negativo</h3>
        <div className="h-64 flex flex-col sm:flex-row items-center justify-center">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={intensityData}
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={80}
                paddingAngle={5}
                dataKey="value"
              >
                {intensityData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
            </PieChart>
          </ResponsiveContainer>
          <div className="flex sm:flex-col gap-4 mt-4 sm:mt-0 px-4">
            {intensityData.map(d => (
              <div key={d.name} className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full" style={{ backgroundColor: d.color }} />
                <span className="text-sm font-medium text-slate-600">{d.name}: {d.value}</span>
              </div>
            ))}
          </div>
        </div>
      </Card>
    </div>
  )
}
