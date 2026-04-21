import React, { useState } from "react";
import { motion } from "motion/react";
import { Card } from "./ui/card";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { HeartHandshake, ArrowRight, User } from "lucide-react";
import { User as UserType } from "../types";
import { AutismCreatureIcon } from "./AutismCreatureIcon";

export function RoleSelection({ 
  onSelectRole,
  onLogin 
}: { 
  onSelectRole: (role: "autistic" | "caregiver") => void,
  onLogin: (user: UserType | string, caregiverObj?: UserType) => void
}) {
  const [step, setStep] = useState<"role" | "login">("role");
  const [isLoginFlow, setIsLoginFlow] = useState(true);
  const [selectedRole, setSelectedRole] = useState<"autistic" | "caregiver" | null>(null);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [birthday, setBirthday] = useState("");
  const [caregiverUsername, setCaregiverUsername] = useState("");
  const [caregiverPassword, setCaregiverPassword] = useState("");
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [showTerms, setShowTerms] = useState(false);

  const handleRoleClick = (role: "autistic" | "caregiver") => {
    setSelectedRole(role);
    onSelectRole(role);
    setStep("login");
    setErrorMsg("");
  };

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRole || (selectedRole === "autistic" && !username.trim()) || (selectedRole === "caregiver" && (!username.trim() || !caregiverUsername.trim()))) return;

    if (!isLoginFlow && !acceptedTerms && selectedRole === "autistic") {
      setErrorMsg("Debes aceptar los Términos y Condiciones para registrarte.");
      return;
    }

    setIsLoading(true);
    setErrorMsg("");

    try {
      if (selectedRole === "autistic") {
        const endpoint = isLoginFlow ? '/api/users/login' : '/api/users/register';
        const res = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username: username.trim().toLowerCase(), password, birthday })
        });
        const data = await res.json();
        if (!res.ok) {
           setErrorMsg(data.error || "Error de autorización.");
        } else {
           onLogin(data);
        }
      } else {
        // Caregiver is always 'auth' endpoint which handles verification and creation if needed
        const payload = { 
          patientId: username.trim().toLowerCase(), 
          caregiverId: caregiverUsername.trim().toLowerCase(),
          password: caregiverPassword
        };
        const res = await fetch('/api/caregiver/auth', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        
        const data = await res.json();
        if (!res.ok || data.error) {
          setErrorMsg(data.error || "Error de autorización.");
        } else {
          onLogin(payload.patientId, data.caregiver);
        }
      }
    } catch (error) {
      console.error(error);
      setErrorMsg("Hubo un error de conexión con el de servidor.");
    } finally {
      setIsLoading(false);
    }
  };

  if (showTerms) {
    return (
       <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
         <Card className="max-w-lg p-6 bg-white max-h-[80vh] overflow-y-auto">
            <h2 className="text-xl font-bold mb-4">Términos y Condiciones Legales</h2>
            <div className="text-sm text-slate-700 space-y-4">
              <p>AutiTrack es una herramienta para el seguimiento y apoyo de personas autistas.</p>
              <p className="font-semibold text-slate-900 border-l-4 border-orange-500 pl-3">
                 AutiTrack podría tener acceso a las cosas escritas y seguimiento durante su desarrollo al manejarse la base de datos, nunca se usarán los datos de usuarios ni se espiarán. Las contraseñas aparecen hasheadas en nuestra base de datos.
              </p>
              <p>Al crearte una cuenta, comprendes la naturaleza de desarrollo de la plataforma y apruebas el almacenamiento de información bajo estas condiciones éticas y experimentales.</p>
            </div>
            <Button className="mt-6 w-full" onClick={() => setShowTerms(false)}>Aceptar y Volver</Button>
         </Card>
       </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6 bg-primary-50 relative">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md space-y-8"
      >
        <div className="text-center space-y-2">
          {step === "role" ? (
            <>
              <div className="w-20 h-20 bg-primary-100 rounded-3xl mx-auto flex items-center justify-center mb-6 shadow-sm">
                <AutismCreatureIcon className="w-12 h-12 text-primary-500" />
              </div>
              <h1 className="text-3xl font-bold text-slate-800 tracking-tight">Bienvenido a AutiTrack</h1>
              <p className="text-slate-500">¿Cómo quieres usar la aplicación hoy?</p>
            </>
          ) : (
            <>
              <div className={`w-20 h-20 rounded-3xl mx-auto flex items-center justify-center mb-6 shadow-sm ${selectedRole === "autistic" ? "bg-primary-100 text-primary-500" : "bg-orange-100 text-orange-500"}`}>
                {selectedRole === "autistic" ? <AutismCreatureIcon className="w-12 h-12" /> : <User className="w-10 h-10" />}
              </div>
              <h1 className="text-3xl font-bold text-slate-800 tracking-tight">
                {selectedRole === "autistic" ? "Ponte en marcha" : "Area de Cuidador"}
              </h1>
              <p className="text-slate-500">
                {selectedRole === "autistic" 
                  ? "Inicia sesión o regístrate para ganar puntos" 
                  : "Introduce tus datos."}
              </p>
            </>
          )}
        </div>

        {step === "role" ? (
          <div className="grid gap-4">
            <Card 
              className="p-6 cursor-pointer hover:border-primary-500 transition-all hover:shadow-md group"
              onClick={() => handleRoleClick("autistic")}
            >
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-primary-100 text-primary-600 flex items-center justify-center group-hover:scale-110 transition-transform">
                  <AutismCreatureIcon className="w-8 h-8" />
                </div>
                <div>
                  <h3 className="font-bold text-lg text-slate-800">Soy Autista</h3>
                  <p className="text-sm text-slate-500">Quiero registrar cómo me siento</p>
                </div>
              </div>
            </Card>

            <Card 
              className="p-6 cursor-pointer hover:border-orange-400 transition-all hover:shadow-md group"
              onClick={() => handleRoleClick("caregiver")}
            >
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-orange-100 text-orange-600 flex items-center justify-center group-hover:scale-110 transition-transform">
                  <HeartHandshake className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="font-bold text-lg text-slate-800">Soy Cuidador/Amigo</h3>
                  <p className="text-sm text-slate-500">Quiero ver el seguimiento</p>
                </div>
              </div>
            </Card>
          </div>
        ) : (
          <Card className="p-6">
            <div className="flex justify-center mb-6 border-b border-slate-100 space-x-8">
               <button 
                 onClick={() => { setIsLoginFlow(true); setErrorMsg(""); }} 
                 className={`pb-2 font-semibold text-sm transition-colors ${isLoginFlow ? 'text-primary-600 border-b-2 border-primary-600' : 'text-slate-400 hover:text-slate-600'}`}>
                 Iniciar Sesión
               </button>
               {selectedRole === "autistic" && (
                 <button 
                   onClick={() => { setIsLoginFlow(false); setErrorMsg(""); }} 
                   className={`pb-2 font-semibold text-sm transition-colors ${!isLoginFlow ? 'text-primary-600 border-b-2 border-primary-600' : 'text-slate-400 hover:text-slate-600'}`}>
                   Registro
                 </button>
               )}
            </div>
            
            {errorMsg && (
              <div className="mb-4 bg-red-50 text-red-600 p-3 rounded-lg text-sm border border-red-100 text-center font-medium">
                {errorMsg}
              </div>
            )}
            <form onSubmit={handleAuth} className="space-y-4">
              {selectedRole === "caregiver" && (
                <>
                  <div className="space-y-2">
                    <Label>Tu Username (Cuidador)</Label>
                    <Input 
                      placeholder="ej. amigo1" 
                      required 
                      value={caregiverUsername} 
                      onChange={e => setCaregiverUsername(e.target.value)} 
                      autoFocus
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Tu Contraseña</Label>
                    <Input 
                      placeholder="••••••••" 
                      type="password"
                      required 
                      value={caregiverPassword} 
                      onChange={e => setCaregiverPassword(e.target.value)} 
                    />
                  </div>
                </>
              )}
              <div className="space-y-2">
                <Label>{selectedRole === "autistic" ? "Nombre de Usuario" : "Username de la persona a cuidar"}</Label>
                <Input 
                  placeholder="ej. pedro123" 
                  required 
                  value={username} 
                  onChange={e => setUsername(e.target.value)} 
                  autoFocus={selectedRole === "autistic"}
                />
              </div>

              {selectedRole === "autistic" && !isLoginFlow && (
                <>
                  <div className="space-y-2">
                    <Label>Contraseña</Label>
                    <Input 
                      type="password"
                      placeholder="••••••••" 
                      required 
                      value={password} 
                      onChange={e => setPassword(e.target.value)} 
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Fecha de Nacimiento (Opcional)</Label>
                    <Input 
                      type="date"
                      value={birthday} 
                      onChange={e => setBirthday(e.target.value)} 
                    />
                  </div>
                  <div className="flex items-start gap-2 pt-2">
                    <input 
                      type="checkbox" 
                      id="terms" 
                      checked={acceptedTerms}
                      onChange={(e) => setAcceptedTerms(e.target.checked)}
                      className="mt-1"
                    />
                    <label htmlFor="terms" className="text-xs text-slate-600">
                      He leído y acepto los <button type="button" onClick={() => setShowTerms(true)} className="text-primary-600 underline">Términos y Condiciones</button>
                    </label>
                  </div>
                </>
              )}

              {selectedRole === "autistic" && isLoginFlow && (
                <div className="space-y-2">
                  <Label>Contraseña</Label>
                  <Input 
                    type="password"
                    placeholder="••••••••" 
                    required 
                    value={password} 
                    onChange={e => setPassword(e.target.value)} 
                  />
                </div>
              )}

              <Button type="submit" className="w-full mt-2" disabled={isLoading} variant={selectedRole === "autistic" ? "default" : "secondary"}>
                {isLoading ? "Validando..." : (
                   <>{isLoginFlow ? "Iniciar Sesión" : "Crear Cuenta"} <ArrowRight className="w-4 h-4 ml-2" /></>
                )}
              </Button>
              <button 
                type="button" 
                onClick={() => { setStep("role"); setUsername(""); setPassword(""); setCaregiverUsername(""); setCaregiverPassword(""); }}
                className="w-full text-sm text-slate-400 hover:text-slate-600 font-medium py-2"
              >
                Volver
              </button>
            </form>
          </Card>
        )}
      </motion.div>
    </div>
  );
}
