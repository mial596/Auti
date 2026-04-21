/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { RoleSelection } from "./components/RoleSelection";
import { CreateEntry } from "./components/CreateEntry";
import { History } from "./components/History";
import { Analytics } from "./components/Analytics";
import { CaregiverDashboard } from "./components/CaregiverDashboard";
import { CaregiverSettings } from "./components/CaregiverSettings";
import { GoalsTab } from "./components/GoalsTab";
import { PointHistory } from "./components/PointHistory";
import { FriendsTab } from "./components/FriendsTab";
import { AutismCreatureIcon } from "./components/AutismCreatureIcon";
import { Incident, Note, User } from "./types";
import { Brain, HeartHandshake, LogOut, PlusCircle, LayoutList, PieChart, Flame, Star, Settings, Users } from "lucide-react";
import confetti from "canvas-confetti";

export default function App() {
  const [role, setRole] = useState<"autistic" | "caregiver" | null>(null);
  const [activeTab, setActiveTab] = useState<"create" | "history" | "analytics" | "goals" | "friends">("create");
  
  const [user, setUser] = useState<User | null>(null);
  const [caregiverTarget, setCaregiverTarget] = useState<string | null>(null);
  const [caregiverUser, setCaregiverUser] = useState<User | null>(null);
  const [showSettings, setShowSettings] = useState(false);

  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [loading, setLoading] = useState(false);
  const [showPushBanner, setShowPushBanner] = useState(false);

  useEffect(() => {
    if (user || caregiverUser) {
      if ('Notification' in window && 'serviceWorker' in navigator) {
        if (Notification.permission === 'default') {
          // Show banner to ask for permission
          setShowPushBanner(true);
        } else if (Notification.permission === 'granted') {
          // Keep subscription active
          subscribeToPush();
        }
      }
    }
  }, [user, caregiverUser]);

  const subscribeToPush = async () => {
    if (!('serviceWorker' in navigator)) return;
    try {
      const permission = await Notification.requestPermission();
      if (permission !== 'granted') return;

      const registration = await navigator.serviceWorker.ready;
      let subscription = await registration.pushManager.getSubscription();
      if (!subscription) {
        const vapidPublicKey = import.meta.env.VITE_VAPID_PUBLIC_KEY;
        const convertedVapidKey = urlBase64ToUint8Array(vapidPublicKey);
        subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: convertedVapidKey
        });
      }
      
      const targetUser = role === "autistic" ? user?.username : caregiverUser?.username;
      if (targetUser && subscription) {
        await fetch('/api/subscribe', {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({ username: targetUser, subscription })
        });
        setShowPushBanner(false);
      }
    } catch (e) {
      console.error(e);
    }
  };

  function urlBase64ToUint8Array(base64String: string) {
    const padding = '='.repeat((4 - base64String.length % 4) % 4);
    const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
    const rawData = window.atob(base64);
    const outputArray = new Uint8Array(rawData.length);
    for (let i = 0; i < rawData.length; ++i) {
      outputArray[i] = rawData.charCodeAt(i);
    }
    return outputArray;
  }

  // Birthday check
  useEffect(() => {
    if (role === "autistic" && user && user.birthday) {
      const today = new Date();
      const parts = user.birthday.split('-');
      if (parts.length === 3) {
         const bMonth = parseInt(parts[1], 10) - 1;
         const bDay = parseInt(parts[2], 10);
         if (today.getMonth() === bMonth && today.getDate() === bDay) {
           if (user.lastBirthdayBonusYear !== today.getFullYear()) {
              fetch('/api/users/claim-birthday', {
                 method: 'POST',
                 headers: {'Content-Type': 'application/json'},
                 body: JSON.stringify({username: user.username})
              }).then(r => r.json()).then(data => {
                 if (data.success) {
                    setUser(data.user);
                    // Trigger massive confetti
                    const duration = 5 * 1000;
                    const animationEnd = Date.now() + duration;
                    const defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 0 };
      
                    const randomInRange = (min: number, max: number) => Math.random() * (max - min) + min;
      
                    const interval: any = setInterval(function() {
                      const timeLeft = animationEnd - Date.now();
      
                      if (timeLeft <= 0) {
                        return clearInterval(interval);
                      }
      
                      const particleCount = 50 * (timeLeft / duration);
                      confetti({ ...defaults, particleCount, origin: { x: randomInRange(0.1, 0.3), y: Math.random() - 0.2 } });
                      confetti({ ...defaults, particleCount, origin: { x: randomInRange(0.7, 0.9), y: Math.random() - 0.2 } });
                    }, 250);
                    
                    alert("¡FELIZ CUMPLEAÑOS! 🎂 Te hemos regalado 500 puntos.");
                 }
              }).catch(console.error);
           }
         }
      }
    }
  }, [user?.username, user?.birthday, role]);

  // Added method to handle updating specific note locally
  const updateNote = (updatedNote: Note) => {
    setNotes(prev => prev.map(n => n.id === updatedNote.id ? updatedNote : n));
  };

  useEffect(() => {
    // Fetch data initially
    const activeUser = role === "autistic" ? user?.username : caregiverTarget;

    if (!activeUser) return;

    setLoading(true);
    Promise.all([
      fetch(`/api/incidents/${activeUser}`).then(res => res.json()).catch(() => []),
      fetch(`/api/notes/${activeUser}`).then(res => res.json()).catch(() => [])
    ]).then(([fetchedIncidents, fetchedNotes]) => {
      setIncidents(fetchedIncidents);
      setNotes(fetchedNotes);
      setLoading(false);
    });
  }, [user, caregiverTarget, role]);

  const handleAddIncident = async (inc: Incident) => {
    if (!user) return;
    const finalInc = { ...inc, userId: user.username };
    
    // Optimistic UI update
    setIncidents(prev => [finalInc, ...prev]);
    try {
      const resp = await fetch('/api/incidents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(finalInc)
      });
      const data = await resp.json();
      if (data.award?.user) {
        setUser(data.award.user);
      }
    } catch (error) {
      console.error("Error saving incident", error);
    }
  };

  const handleAddNote = async (note: Note) => {
    if (!user) return;
    const finalNote = { ...note, userId: user.username };

    // Optimistic UI update
    setNotes(prev => [finalNote, ...prev]);
    try {
      const resp = await fetch('/api/notes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(finalNote)
      });
      const data = await resp.json();
      if (data.award?.user) {
        setUser(data.award.user);
      }
    } catch (error) {
      console.error("Error saving note", error);
    }
  };

  if (!role || (role === "autistic" && !user) || (role === "caregiver" && !caregiverTarget)) {
    return <RoleSelection 
             onSelectRole={setRole} 
             onLogin={(payload, caregiverObj) => {
               if (typeof payload === "string") {
                 setCaregiverTarget(payload);
                 if (caregiverObj) setCaregiverUser(caregiverObj); 
               }
               else setUser(payload);
             }} 
           />;
  }

  return (
    <div className="min-h-screen bg-slate-50 pb-24 text-slate-900">
      <header className="bg-white border-b border-slate-100 flex flex-col sticky top-0 z-10">
        <div className="px-4 py-4 md:px-8 max-w-3xl mx-auto flex items-center justify-between w-full">
          <div className="flex items-center gap-2">
            <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${role === "autistic" ? "bg-primary-100 text-primary-600" : "bg-orange-100 text-orange-600"}`}>
              {role === "autistic" ? <AutismCreatureIcon className="w-5 h-5" /> : <HeartHandshake className="w-5 h-5" />}
            </div>
            <div>
              <h1 className="font-bold text-lg leading-tight">AutiTrack</h1>
              <p className="text-xs text-slate-400 font-medium">{role === "autistic" ? `@${user?.username}` : `Viendo a @${caregiverTarget}`}</p>
            </div>
          </div>
          <button 
            onClick={() => {
              setRole(null);
              setUser(null);
              setCaregiverTarget(null);
              setActiveTab("create");
            }}
            className="flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-slate-800 transition-colors bg-slate-100 px-3 py-1.5 rounded-lg"
          >
            <LogOut className="w-4 h-4" /> Salir
          </button>
        </div>
        {role === "autistic" && user && (
          <div className="bg-primary-50 py-2 px-4 shadow-inner">
            <div className="max-w-3xl mx-auto flex justify-between items-center text-sm font-bold">
              <div className="flex flex-1 items-center gap-2 text-primary-700">
                <Star className="w-4 h-4 fill-primary-500 text-primary-500" />
                <span>{user.points} pts</span>
              </div>
              <div className="flex gap-2">
                <div className="flex items-center gap-2 text-orange-600 bg-orange-100 px-3 py-1 rounded-full shadow-sm">
                  <Flame className={`w-4 h-4 ${user.streak > 0 ? "fill-orange-500" : ""}`} />
                  <span>Racha x{user.streak}</span>
                </div>
                <button
                  onClick={() => setShowSettings(true)}
                  className="flex items-center gap-1.5 text-slate-600 bg-white border border-slate-200 px-3 py-1 rounded-full shadow-sm hover:bg-slate-50 transition"
                >
                  <Settings className="w-3.5 h-3.5" />
                  <span>Cuidadores</span>
                </button>
              </div>
            </div>
          </div>
        )}
        {role === "caregiver" && caregiverUser && (
          <div className="bg-orange-50 py-2 px-4 shadow-inner border-b border-orange-100">
            <div className="max-w-3xl mx-auto flex flex-col sm:flex-row justify-between items-center text-sm font-bold">
              <div className="flex items-center gap-2 text-orange-700">
                 <span>¡Hola @{caregiverUser.username}! Cuidando de @{caregiverTarget}</span>
              </div>
              <div className="flex items-center gap-2 text-orange-600 bg-white border border-orange-200 px-3 py-1 rounded-full shadow-sm mt-2 sm:mt-0">
                <Star className="w-4 h-4 fill-orange-500 text-orange-500" />
                <span>Tus puntos: {caregiverUser.points} pts</span>
              </div>
            </div>
          </div>
        )}
      </header>

      {showPushBanner && (
         <div className="bg-blue-50 border-b border-blue-100 p-3 text-center text-sm font-medium text-blue-800 flex justify-center items-center gap-4">
            <span>¡Activa las notificaciones para saber cuando hay nuevos mensajes o anotaciones!</span>
            <button onClick={subscribeToPush} className="bg-blue-600 text-white px-3 py-1 rounded-full hover:bg-blue-700 text-xs shadow-sm">Activar</button>
         </div>
      )}

      {showSettings && user && (
        <CaregiverSettings 
          user={user} 
          onChange={(u) => setUser(u)} 
          onClose={() => setShowSettings(false)} 
        />
      )}

      <main className="max-w-3xl mx-auto p-4 md:p-8">
        {loading ? (
          <div className="flex justify-center p-12">
            <p className="text-slate-400 animate-pulse font-medium">Sincronizando datos...</p>
          </div>
        ) : (
          <>
            {role === "autistic" && (
              <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                {activeTab === "create" && user && (
                  <CreateEntry 
                    user={user}
                    onAddIncident={handleAddIncident} 
                    onAddNote={handleAddNote} 
                  />
                )}
                {activeTab === "history" && (
                  <History incidents={incidents} notes={notes} user={user} />
                )}
                {activeTab === "analytics" && (
                  <Analytics incidents={incidents} />
                )}
                {activeTab === "goals" && user && (
                  <GoalsTab currentUser={user.username} role="autistic" />
                )}
                {activeTab === "friends" && user && (
                  <FriendsTab user={user} setUser={setUser} />
                )}
              </div>
            )}

            {role === "caregiver" && caregiverUser && (
              <div className="space-y-6">
                 <CaregiverDashboard caregiverUser={caregiverUser} setCaregiverUser={setCaregiverUser} incidents={incidents} notes={notes} updateNote={updateNote} />
                 <GoalsTab currentUser={caregiverTarget!} caregiverId={caregiverUser.username} role="caregiver" />
              </div>
            )}
          </>
        )}
      </main>

      {/* Bottom Navigation for Autistic Role */}
      {role === "autistic" && (
        <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-slate-100 pb-safe z-20">
          <div className="max-w-3xl mx-auto flex justify-around p-3">
            <NavItem 
              icon={<PlusCircle className="w-6 h-6" />} 
              label="Registrar" 
              isActive={activeTab === "create"} 
              onClick={() => setActiveTab("create")} 
            />
            <NavItem 
              icon={<LayoutList className="w-6 h-6" />} 
              label="Historial" 
              isActive={activeTab === "history"} 
              onClick={() => setActiveTab("history")} 
            />
            <NavItem 
              icon={<PieChart className="w-6 h-6" />} 
              label="Análisis" 
              isActive={activeTab === "analytics"} 
              onClick={() => setActiveTab("analytics")} 
            />
            <NavItem 
              icon={<Star className="w-6 h-6" />} 
              label="Objetivos" 
              isActive={activeTab === "goals"} 
              onClick={() => setActiveTab("goals")} 
            />
            <NavItem 
              icon={<Users className="w-6 h-6" />} 
              label="Piezas" 
              isActive={activeTab === "friends"} 
              onClick={() => setActiveTab("friends")} 
            />
          </div>
        </nav>
      )}
    </div>
  );
}

function NavItem({ icon, label, isActive, onClick }: { icon: React.ReactNode, label: string, isActive: boolean, onClick: () => void }) {
  return (
    <button 
      onClick={onClick}
      className={`flex flex-col items-center justify-center w-20 gap-1 transition-colors ${isActive ? "text-primary-600" : "text-slate-400 hover:text-slate-600"}`}
    >
      <div className={`p-1.5 rounded-xl transition-all ${isActive ? "bg-primary-50" : "bg-transparent"}`}>
        {icon}
      </div>
      <span className="text-[10px] font-bold mt-0.5">{label}</span>
    </button>
  );
}

