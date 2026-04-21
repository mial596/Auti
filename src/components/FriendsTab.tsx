import React, { useState, useEffect } from "react";
import { User } from "../types";
import { Card } from "./ui/card";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { AutismCreatureIcon } from "./AutismCreatureIcon";
import { Plus, MessageCircle, Gift, Send } from "lucide-react";
import confetti from "canvas-confetti";

export function FriendsTab({ user, setUser }: { user: User, setUser: (u: User) => void }) {
  const [friends, setFriends] = useState<string[]>([]);
  const [newFriend, setNewFriend] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [activeChat, setActiveChat] = useState<string | null>(null);

  useEffect(() => {
    fetch(`/api/friends/${user.username}`)
      .then(r => r.json())
      .then(data => setFriends(data.friends || []));
  }, [user.username]);

  const addFriend = async () => {
    if (!newFriend.trim()) return;
    setErrorMsg("");
    try {
      const res = await fetch('/api/friends/add', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: user.username, friendUsername: newFriend.trim().toLowerCase() })
      });
      const data = await res.json();
      if (data.error) {
        setErrorMsg(data.error);
      } else {
        setFriends(data.user.friends);
        setNewFriend("");
        alert("¡Pieza de puzle añadida con éxito!");
      }
    } catch {
      setErrorMsg("Error al conectar.");
    }
  };

  if (activeChat) {
    return <ChatInterface user={user} friend={activeChat} onBack={() => setActiveChat(null)} setUser={setUser} />;
  }

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <Card className="p-5 border-orange-200 bg-orange-50 shadow-sm text-center">
        <h2 className="text-xl font-bold text-orange-600 flex items-center justify-center gap-2 mb-2">
          <AutismCreatureIcon className="w-6 h-6" /> Piezas de Puzle
        </h2>
        <p className="text-sm text-orange-800">Conecta con otros y envíales puntos o mensajes.</p>
      </Card>

      <Card className="p-5">
        <h3 className="font-bold text-slate-800 mb-3">Encontrar un Amigo</h3>
        <div className="flex gap-2">
          <Input 
            placeholder="Username del amigo..." 
            value={newFriend} 
            onChange={e => setNewFriend(e.target.value)} 
          />
          <Button onClick={addFriend} className="bg-orange-500 hover:bg-orange-600">
            <Plus className="w-5 h-5" />
          </Button>
        </div>
        {errorMsg && <p className="text-xs text-red-500 mt-2 font-bold">{errorMsg}</p>}
      </Card>

      <div className="space-y-3">
        <h3 className="font-bold text-slate-800">Tus Amigos ({friends.length})</h3>
        {friends.length === 0 && <p className="text-sm text-slate-400">Aún no has añadido a nadie.</p>}
        {friends.map(f => (
          <Card key={f} className="p-4 flex items-center justify-between border-slate-100 shadow-sm hover:shadow-md transition cursor-pointer" onClick={() => setActiveChat(f)}>
             <div className="flex items-center gap-3">
               <div className="w-10 h-10 bg-orange-100 rounded-full flex items-center justify-center text-orange-600">
                  <AutismCreatureIcon className="w-5 h-5" />
               </div>
               <span className="font-bold text-slate-700">@{f}</span>
             </div>
             <Button variant="ghost" size="icon" className="text-orange-500 hover:bg-orange-100 hover:text-orange-600">
                <MessageCircle className="w-5 h-5" />
             </Button>
          </Card>
        ))}
      </div>
    </div>
  );
}

function ChatInterface({ user, friend, onBack, setUser }: { user: User, friend: string, onBack: () => void, setUser: (u: User) => void }) {
   const [messages, setMessages] = useState<any[]>([]);
   const [text, setText] = useState("");
   const [pointsToSend, setPointsToSend] = useState("");

   const fetchMessages = () => {
      fetch(`/api/messages/${user.username}/${friend}`)
        .then(r => r.json())
        .then(setMessages);
   };

   useEffect(() => {
     fetchMessages();
     const int = setInterval(fetchMessages, 5000);
     return () => clearInterval(int);
   }, [friend]);

   const sendMessage = async (type: 'text' | 'points' | 'sticker', content: string, data?: any) => {
      if (type === 'points') {
         const p = parseInt(data.amount);
         if (isNaN(p) || p <= 0 || p > user.points) {
            alert("Puntos inválidos o insuficientes.");
            return;
         }
      }

      await fetch('/api/messages', {
         method: 'POST',
         headers: {'Content-Type': 'application/json'},
         body: JSON.stringify({ senderId: user.username, receiverId: friend, type, content, data })
      });
      
      if (type === 'points') {
         confetti();
         setUser({ ...user, points: user.points - parseInt(data.amount) });
         setPointsToSend("");
      } else {
         setText("");
      }
      
      fetchMessages();
   };

   return (
      <div className="flex flex-col h-[70vh] bg-slate-50 rounded-2xl overflow-hidden border border-slate-200">
         <div className="bg-white p-4 border-b border-slate-100 flex items-center justify-between shadow-sm z-10">
            <button onClick={onBack} className="text-sm font-bold text-slate-500 hover:text-slate-800">
               &larr; Volver
            </button>
            <span className="font-bold text-slate-800 flex items-center gap-2">
               <AutismCreatureIcon className="w-5 h-5 text-orange-500" />
               @{friend}
            </span>
         </div>
         
         <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {messages.map(m => {
               const isMe = m.senderId === user.username;
               return (
                  <div key={m.id} className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}>
                     <div className={`max-w-[75%] p-3 rounded-2xl ${isMe ? 'bg-orange-500 text-white rounded-tr-none' : 'bg-white border border-slate-200 text-slate-800 rounded-tl-none'} shadow-sm text-sm`}>
                        {m.type === 'text' && m.content}
                        {m.type === 'sticker' && <span className="text-4xl">{m.content}</span>}
                        {m.type === 'points' && (
                           <div className="flex flex-col items-center">
                              <Gift className="w-8 h-8 mb-1" />
                              <span className="font-bold text-lg">{m.data.amount} pts</span>
                              <span className="text-xs opacity-80">{isMe ? 'Has enviado' : 'Has recibido'}</span>
                           </div>
                        )}
                     </div>
                  </div>
               )
            })}
         </div>

         <div className="bg-white border-t border-slate-200 p-3">
             <div className="flex gap-2 mb-2">
                 {['✨','🐢','🦕','🚂','🎧','🧩'].map(emoji => (
                    <button key={emoji} onClick={() => sendMessage('sticker', emoji)} className="p-2 hover:bg-slate-100 rounded-lg text-xl transition-colors">
                       {emoji}
                    </button>
                 ))}
                 <div className="flex-1"></div>
                 <div className="flex items-center gap-1 bg-orange-50 px-2 rounded-lg border border-orange-200">
                    <Input 
                      type="number" 
                      placeholder="Pts" 
                      className="w-16 h-8 text-sm" 
                      value={pointsToSend} 
                      onChange={e => setPointsToSend(e.target.value)} 
                    />
                    <Button size="sm" onClick={() => sendMessage('points', 'Enviado regalo', {amount: pointsToSend})} className="h-8 bg-orange-500 hover:bg-orange-600" disabled={!pointsToSend}>
                       <Gift className="w-4 h-4" />
                    </Button>
                 </div>
             </div>
             <form onSubmit={e => { e.preventDefault(); if (text.trim()) sendMessage('text', text); }} className="flex gap-2">
                 <Input 
                   placeholder="Escribe un mensaje..." 
                   value={text}
                   onChange={e => setText(e.target.value)}
                   className="flex-1"
                 />
                 <Button type="submit" disabled={!text.trim()} className="bg-slate-800 hover:bg-slate-900">
                    <Send className="w-4 h-4" />
                 </Button>
             </form>
         </div>
      </div>
   );
}
