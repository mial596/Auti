import express from "express";
import { createServer as createViteServer } from "vite";
import mongoose from "mongoose";
import path from "path";
import { format, differenceInDays } from "date-fns";
import bcrypt from "bcryptjs";
import webpush from "web-push";

const VAPID_PUBLIC_KEY = 'BKF6sDfw7PIJ4ZhmU7vPWHTmuuFXW7aLtEF8A0jS1fQmIzwds2qFzYaKoCsE2epBT-nSbgcKfG1R0T-scSFn5LU';
const VAPID_PRIVATE_KEY = process.env.VAPID_PRIVATE_KEY || 'Qmokh6-4HM-fvpbYYBMjVX2nwq7sDD2qCFUfSAk5F28';
webpush.setVapidDetails('mailto:soporte@autitrack.app', VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY);

const MONGO_URI = process.env.MONGODB_URI || "mongodb+srv://user1:pass1@autismo.i2boieb.mongodb.net/?appName=Autismo";

const userSchema = new mongoose.Schema({
  username: { type: String, unique: true, required: true },
  password: { type: String }, // Hashed password
  points: { type: Number, default: 0 },
  streak: { type: Number, default: 0 },
  lastEntryDate: { type: String, default: "" },
  approvedCaregivers: { type: [String], default: [] },
  friends: { type: [String], default: [] }, // "Piezas de puzle" (others users)
  pushSubscriptions: { type: [Object], default: [] },
  birthday: { type: String, default: "" },
  lastBirthdayBonusYear: { type: Number, default: 0 },
  createdAt: { type: Number, default: Date.now }
});

const incidentSchema = new mongoose.Schema({
  id: String,
  userId: String,
  date: String,
  time: String,
  situation: String,
  intensity: Number,
  location: String,
  activity: String,
  duration: Number,
  createdAt: Number
});

const noteSchema = new mongoose.Schema({
  id: String,
  userId: String,
  date: String,
  content: String,
  image: String,
  isShared: Boolean,
  createdAt: Number
});

const goalSchema = new mongoose.Schema({
  id: String,
  patientId: String,
  caregiverId: String,
  title: String,
  pointsReward: Number,
  status: String,
  createdAt: Number
});

const pointTransactionSchema = new mongoose.Schema({
  id: String,
  userId: String,
  amount: Number,
  reason: String,
  createdAt: { type: Number, default: Date.now }
});

const messageSchema = new mongoose.Schema({
  id: String,
  senderId: String,
  receiverId: String,
  content: String,
  type: String, 
  data: Object, 
  createdAt: { type: Number, default: Date.now }
});

const UserModel = mongoose.model('User', userSchema);
const IncidentModel = mongoose.model('Incident', incidentSchema);
const NoteModel = mongoose.model('Note', noteSchema);
const GoalModel = mongoose.model('Goal', goalSchema);
const PointTransactionModel = mongoose.model('PointTransaction', pointTransactionSchema);
const MessageModel = mongoose.model('Message', messageSchema);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '10mb' }));

  // Connect to MongoDB
  try {
    await mongoose.connect(MONGO_URI);
    console.log('Connected to MongoDB');
  } catch (error) {
    console.error('MongoDB connection error:', error);
  }

  // API Routes

  // Auth / Users
  app.post('/api/users/register', async (req, res) => {
    try {
      const { username, password, birthday } = req.body;
      if (!username || !password) return res.status(400).json({ error: 'Faltan credenciales' });

      let user = await UserModel.findOne({ username });
      if (user) {
        return res.status(400).json({ error: 'El usuario ya existe. Inicia sesión.' });
      }

      const hashedPassword = await bcrypt.hash(password, 10);
      user = new UserModel({ username, password: hashedPassword, birthday: birthday || "" });
      await user.save();
      
      res.json(user);
    } catch (error) {
      res.status(500).json({ error: 'Database error' });
    }
  });

  app.post('/api/users/claim-birthday', async (req, res) => {
    try {
      const { username } = req.body;
      const user = await UserModel.findOne({ username });
      if (!user || !user.birthday) return res.status(400).json({ error: 'Usuario sin cumpleaños' });
      
      const today = new Date();
      // Format of birthday is expected to be YYYY-MM-DD
      const parts = user.birthday.split('-');
      if (parts.length === 3) {
         const bMonth = parseInt(parts[1], 10) - 1;
         const bDay = parseInt(parts[2], 10);
         
         if (today.getMonth() === bMonth && today.getDate() === bDay) {
            const currentYear = today.getFullYear();
            if (user.lastBirthdayBonusYear !== currentYear) {
               user.lastBirthdayBonusYear = currentYear;
               user.points += 500; // Big bonus for birthday
               await user.save();
               await logPoints(username, 500, '¡Regalo de Cumpleaños!');
               return res.json({ success: true, pointsAwarded: 500, user });
            }
         }
      }
      res.json({ success: false });
    } catch (error) {
      res.status(500).json({ error: 'Database error' });
    }
  });

  app.post('/api/users/login', async (req, res) => {
    try {
      const { username, password } = req.body;
      if (!username) return res.status(400).json({ error: 'Username missing' });

      let user = await UserModel.findOne({ username });
      if (!user) {
         return res.status(404).json({ error: 'Usuario no encontrado' });
      }

      // Backward compatibility for old test users without password
      if (user.password && password) {
         const isMatch = await bcrypt.compare(password, user.password);
         if (!isMatch) return res.status(401).json({ error: 'Contraseña incorrecta' });
      } else if (!user.password && password) {
         // Auto migrate: set password if none exists
         user.password = await bcrypt.hash(password, 10);
         await user.save();
      }

      res.json(user);
    } catch (error) {
      res.status(500).json({ error: 'Database error' });
    }
  });

  // Common point logging
  const logPoints = async (userId: string, amount: number, reason: string) => {
    if (amount === 0) return;
    const t = new PointTransactionModel({ id: Array.from({length: 16}, () => Math.random().toString(36)[2]).join(''), userId, amount, reason });
    await t.save();
  }

  // Common gamification logic
  const awardPoints = async (userId: string, isIntensidadCero: boolean = false) => {
    if (!userId) return null;
    const user = await UserModel.findOne({ username: userId });
    if (!user) return null;

    const todayDateStr = format(new Date(), "yyyy-MM-dd");
    let pointsEarned = isIntensidadCero ? 30 : 10; // Positive experiences give MORE points
    let isDailyBonus = false;

    if (!user.lastEntryDate) {
      // First ever entry
      user.streak = 1;
      pointsEarned += 50; 
      isDailyBonus = true;
    } else {
      const today = new Date(todayDateStr);
      const lastEntry = new Date(user.lastEntryDate);
      const diff = differenceInDays(today, lastEntry);

      if (diff === 1) {
        // Yesterday's entry -> continue streak
        user.streak += 1;
        pointsEarned += 50;
        isDailyBonus = true;
      } else if (diff > 1) {
        // Broken streak
        user.streak = 1;
        pointsEarned += 50;
        isDailyBonus = true;
      }
    }

    user.points += pointsEarned;
    user.lastEntryDate = todayDateStr;
    await user.save();
    
    await logPoints(userId, pointsEarned, isIntensidadCero ? 'Registro Positivo' : 'Nuevo Registro');
    if (isDailyBonus) {
      await logPoints(userId, 50, 'Racha Diaria');
    }
    
    return { user, pointsEarned, isDailyBonus };
  };

  app.post('/api/users/caregivers', async (req, res) => {
    try {
      const { username, approvedCaregivers } = req.body;
      const user = await UserModel.findOne({ username });
      if (!user) return res.status(404).json({ error: 'User missing' });
      user.approvedCaregivers = approvedCaregivers;
      await user.save();
      res.json(user);
    } catch (err) {
      res.status(500).json({ error: 'DB Error' });
    }
  });

  app.post('/api/caregiver/auth', async (req, res) => {
    try {
      const { patientId, caregiverId, password } = req.body;
      const patient = await UserModel.findOne({ username: patientId });
      
      if (!patient) return res.status(404).json({ error: 'Paciente no encontrado.' });
      
      if (!patient.approvedCaregivers.includes(caregiverId)) {
        return res.status(403).json({ error: 'Acceso denegado. El paciente debe añadir tu nombre de usuario en sus ajustes antes de que puedas ver sus datos.' });
      }

      let caregiver = await UserModel.findOne({ username: caregiverId });
      if (!caregiver) {
          return res.status(404).json({ error: 'Usuario cuidador no encontrado. Regístrate primero desde la pantalla principal.' });
      }

      if (caregiver.password && password) {
         const isMatch = await bcrypt.compare(password, caregiver.password);
         if (!isMatch) return res.status(401).json({ error: 'Contraseña de cuidador incorrecta.' });
      }

      res.json({ success: true, patient, caregiver });
    } catch (err) {
      res.status(500).json({ error: 'DB Error' });
    }
  });

  app.get('/api/incidents/:username', async (req, res) => {
    try {
      const incidents = await IncidentModel.find({ userId: req.params.username }).sort({ createdAt: -1 });
      res.json(incidents);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch incidents' });
    }
  });

  app.post('/api/incidents', async (req, res) => {
    try {
      const newIncident = new IncidentModel(req.body);
      await newIncident.save();
      
      const award = await awardPoints(newIncident.userId as string, newIncident.intensity === 0);
      
      const user = await UserModel.findOne({ username: newIncident.userId });
      if (user && user.approvedCaregivers && user.approvedCaregivers.length > 0) {
        for (const cg of user.approvedCaregivers) {
          sendPushNotification(cg, { title: 'Nuevo registro', body: `¡@${user.username} ha añadido un nuevo registro de intensidad ${newIncident.intensity}!` });
        }
      }

      res.json({ incident: newIncident, award });
    } catch (error) {
      res.status(500).json({ error: 'Failed to save incident' });
    }
  });

  app.get('/api/notes/:username', async (req, res) => {
    try {
      const notes = await NoteModel.find({ userId: req.params.username }).sort({ createdAt: -1 });
      res.json(notes);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch notes' });
    }
  });

  app.post('/api/notes', async (req, res) => {
    try {
      const newNote = new NoteModel(req.body);
      
      if (newNote.pointsOffered && newNote.pointsOffered > 0) {
        const user = await UserModel.findOne({ username: newNote.userId });
        if (user && user.points >= newNote.pointsOffered) {
          user.points -= newNote.pointsOffered;
          await user.save();
        } else {
          newNote.pointsOffered = 0; // Not enough points
        }
      }
      
      await newNote.save();
      
      const award = await awardPoints(newNote.userId as string);

      if (newNote.isShared) {
         const usr = await UserModel.findOne({username: newNote.userId});
         if (usr && usr.approvedCaregivers) {
            for (const cg of usr.approvedCaregivers) {
               await sendPushNotification(cg, { title: `Nueva anotación de @${usr.username}`, body: 'Ha escrito algo nuevo que puedes leer.', url: '/' });
            }
         }
      }

      res.json({ note: newNote, award });
    } catch (error) {
      res.status(500).json({ error: 'Failed to save note' });
    }
  });

  app.post('/api/notes/:id/read', async (req, res) => {
    try {
      const { caregiverId } = req.body;
      const note = await NoteModel.findOne({ id: req.params.id });
      if (!note) return res.status(404).json({ error: 'Nota no encontrada' });

      if (!note.readBy.includes(caregiverId)) {
        note.readBy.push(caregiverId);
        let pointsEarned = 0;
        
        if (note.pointsOffered && note.pointsOffered > 0) {
          const caregiver = await UserModel.findOne({ username: caregiverId });
          if (caregiver) {
            caregiver.points += note.pointsOffered;
            pointsEarned = note.pointsOffered;
            await caregiver.save();
            await logPoints(caregiverId, pointsEarned, `Recompensa por leer nota`);
            await logPoints(note.userId as string, -pointsEarned, `Recompensa dada a @${caregiverId} por nota`);
          }
          note.pointsOffered = 0; // Bounty claimed
        }
        
        await note.save();
        return res.json({ success: true, note, pointsEarned });
      }
      
      res.json({ success: false, msg: "Ya leído", note });
    } catch (error) {
      res.status(500).json({ error: 'DB Error' });
    }
  });

  app.put('/api/notes/:id', async (req, res) => {
    try {
      const note = await NoteModel.findOne({ id: req.params.id });
      if (!note) return res.status(404).json({ error: 'Nota no encontrada' });
      // update content and images if requested
      if (req.body.content !== undefined) note.content = req.body.content;
      if (req.body.images !== undefined) note.images = req.body.images;
      if (req.body.isShared !== undefined) note.isShared = req.body.isShared;
      
      await note.save();
      res.json(note);
    } catch (e) {
      res.status(500).json({error: 'Failed to update'});
    }
  });

  app.get('/api/users/:username/point-history', async (req, res) => {
    try {
      const hist = await PointTransactionModel.find({ userId: req.params.username }).sort({ createdAt: -1 });
      res.json(hist);
    } catch (e) {
      res.status(500).json({error: 'Failed to fetch'});
    }
  });

  // Goals endpoints
  app.get('/api/goals/:username', async (req, res) => {
    try {
      const goals = await GoalModel.find({ $or: [{ patientId: req.params.username }, { caregiverId: req.params.username }] }).sort({ createdAt: -1 });
      res.json(goals);
    } catch (e) {
      res.status(500).json({error: 'Failed to fetch goals'});
    }
  });

  app.post('/api/goals', async (req, res) => {
    try {
      const goal = new GoalModel(req.body);
      
      // Deduct from caregiver now to lock points in escrow
      if (goal.pointsReward > 0) {
        const cg = await UserModel.findOne({username: goal.caregiverId});
        if (cg && cg.points >= goal.pointsReward) {
          cg.points -= goal.pointsReward;
          await cg.save();
          await logPoints(cg.username as string, -goal.pointsReward, `Ofrecido en objetivo ${goal.title}`);
        } else {
           return res.status(400).json({error: 'Puntos insuficientes'});
        }
      }

      await goal.save();

      // Send Push notification to patient
      await sendPushNotification(goal.patientId as string, { title: '¡Nuevo Objetivo Fijado!', body: `Tu cuidador te ha puesto el objetivo: ${goal.title}`, url: '/' });

      res.json(goal);
    } catch (e) {
      res.status(500).json({error: 'Failed to save goal'});
    }
  });

  app.put('/api/goals/:id/status', async (req, res) => {
    try {
      const goal = await GoalModel.findOne({ id: req.params.id });
      if (!goal) return res.status(404).json({error: 'Goal not found'});
      
      const { status } = req.body;
      goal.status = status;

      if (status === 'approved') {
        // Patient gets points
        const patient = await UserModel.findOne({ username: goal.patientId });
        if (patient) {
          patient.points += goal.pointsReward;
          await patient.save();
          await logPoints(patient.username as string, goal.pointsReward, `Objetivo completado: ${goal.title}`);
        }
      } else if (status === 'rejected') {
        const cg = await UserModel.findOne({username: goal.caregiverId});
        if (cg) {
          cg.points += goal.pointsReward;
          await cg.save();
          await logPoints(cg.username as string, goal.pointsReward, `Puntos devueltos (objetivo rechazado)`);
        }
      }
      
      await goal.save();
      res.json(goal);
    } catch (e) {
      res.status(500).json({error: 'Failed to update goal'});
    }
  });

  // ========== PUSH NOTIFICATIONS ==========
  app.post('/api/subscribe', async (req, res) => {
    try {
      const { username, subscription } = req.body;
      const user = await UserModel.findOne({ username });
      if (!user) return res.status(404).json({ error: 'User not found' });
      
      // Check if subscription exists
      const exists = user.pushSubscriptions?.some(s => s.endpoint === subscription.endpoint);
      if (!exists) {
        user.pushSubscriptions = user.pushSubscriptions || [];
        user.pushSubscriptions.push(subscription);
        await user.save();
      }
      res.status(201).json({});
    } catch (e) {
      res.status(500).json({error: 'Failed to subscribe'});
    }
  });

  async function sendPushNotification(username: string, payload: {title: string, body: string, url?: string}) {
    const user = await UserModel.findOne({ username });
    if (!user || !user.pushSubscriptions || user.pushSubscriptions.length === 0) return;

    for (const sub of user.pushSubscriptions) {
      try {
        await webpush.sendNotification(sub, JSON.stringify(payload));
      } catch (err: any) {
        if (err.statusCode === 410 || err.statusCode === 404) {
          user.pushSubscriptions = user.pushSubscriptions.filter((s: any) => s.endpoint !== sub.endpoint);
        }
      }
    }
    await user.save();
  }

  app.post('/api/push/test', async (req, res) => {
     await sendPushNotification(req.body.username, { title: 'Puzle Notification', body: '¡Funciona tu conexión!' });
     res.json({success: true});
  });

  // ========== FRIENDS / PIEZAS DE PUZLE ==========
  app.post('/api/friends/add', async (req, res) => {
    try {
      const { username, friendUsername } = req.body;
      
      if (username === friendUsername) return res.status(400).json({error: 'No puedes añadirte a ti mismo.'});
      
      const user = await UserModel.findOne({ username });
      const friend = await UserModel.findOne({ username: friendUsername });
      
      if (!user || !friend) return res.status(404).json({error: 'Usuario no encontrado'});
      
      if (!user.friends.includes(friendUsername)) {
         user.friends.push(friendUsername);
      }
      if (!friend.friends.includes(username)) {
         friend.friends.push(username);
         // Notify friend
         await sendPushNotification(friendUsername, { title: '¡Nueva Pieza de Puzle!', body: `¡${username} te ha añadido a sus amigos!` });
      }
      
      await user.save();
      await friend.save();
      
      res.json({ success: true, user });
    } catch (e) {
      res.status(500).json({error: 'Failed'});
    }
  });

  app.get('/api/friends/:username', async (req, res) => {
     try {
        const user = await UserModel.findOne({ username: req.params.username });
        if (!user) return res.status(404).json({error: 'Not found'});
        res.json({ friends: user.friends || [] });
     } catch(e) {
        res.status(500).json({error: 'Failed'});
     }
  });

  app.get('/api/messages/:userA/:userB', async (req, res) => {
     try {
       const msgs = await MessageModel.find({
          $or: [
             { senderId: req.params.userA, receiverId: req.params.userB },
             { senderId: req.params.userB, receiverId: req.params.userA }
          ]
       }).sort({createdAt: 1});
       res.json(msgs);
     } catch(e) { res.status(500).json({error: 'Failed'}); }
  });

  app.post('/api/messages', async (req, res) => {
     try {
        const { senderId, receiverId, content, type, data } = req.body;
        
        const msg = new MessageModel({
           id: Array.from({length: 16}, () => Math.random().toString(36)[2]).join(''),
           senderId, receiverId, content, type, data,
           createdAt: Date.now()
        });
        
        await msg.save();
        
        if (type === 'points') {
           const sender = await UserModel.findOne({username: senderId});
           const receiver = await UserModel.findOne({username: receiverId});
           if (sender && receiver && sender.points >= data.amount) {
               sender.points -= data.amount;
               receiver.points += data.amount;
               await sender.save();
               await receiver.save();
               await logPoints(senderId, -data.amount, `Enviado a ${receiverId}`);
               await logPoints(receiverId, data.amount, `Recibido de ${senderId}`);
           }
        }
        
        // Push notification
        await sendPushNotification(receiverId, { title: `Mensaje de ${senderId}`, body: type === 'text' ? content : `¡Te ha enviado un ${type}!` });
        
        res.json(msg);
     } catch(e) {
        res.status(500).json({error: 'Failed'});
     }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
