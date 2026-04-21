import jsPDF from "jspdf"
import autoTable from "jspdf-autotable"
import { Incident, User } from "../types"
import { format, isWithinInterval, parseISO, eachDayOfInterval, min, max } from "date-fns"
import { es } from "date-fns/locale"

export function exportIncidentsToPDF(incidents: Incident[], user: User, startDate?: Date, endDate?: Date) {
  let filtered = [...incidents];
  
  if (startDate && endDate) {
    filtered = filtered.filter(inc => {
      const d = parseISO(inc.date);
      return isWithinInterval(d, { start: startDate, end: endDate });
    });
  }
  
  const sorted = filtered.sort((a, b) => b.createdAt - a.createdAt)

  // Separar intensidades
  const negatives = sorted.filter(i => i.intensity > 0);
  const positivesCount = sorted.filter(i => i.intensity === 0).length;

  const doc = new jsPDF()
  
  doc.setFont("helvetica", "bold")
  doc.setFontSize(20)
  doc.text("Registro de Incidencias", 14, 22)
  doc.setFontSize(10)
  doc.setFont("helvetica", "normal")
  
  let currentY = 28;
  doc.text(`Usuario: @${user.username}`, 14, currentY); currentY += 6;
  
  if (user.birthday) {
    doc.text(`Fecha de Nacimiento: ${format(parseISO(user.birthday), "dd/MM/yyyy")}`, 14, currentY); currentY += 6;
  }
  
  doc.text(`Generado: ${format(new Date(), "dd 'de' MMMM, yyyy", { locale: es })}`, 14, currentY); currentY += 6;
  
  if (startDate && endDate) {
    doc.text(`Rango: ${format(startDate, "dd/MM/yyyy")} - ${format(endDate, "dd/MM/yyyy")}`, 14, currentY); currentY += 6;
  }

  doc.setFont("helvetica", "italic");
  doc.setTextColor(34, 197, 94); // Green
  doc.text(`${positivesCount} registros positivos (Intensidad 0) en este rango.`, 14, currentY);
  doc.setTextColor(0, 0, 0);
  currentY += 10;

  // Add Calendar
  doc.setFont("helvetica", "bold");
  doc.text("Calendario de Estado Diario", 14, currentY);
  currentY += 6;
  
  let calStart = startDate;
  let calEnd = endDate;
  if (!calStart || !calEnd) {
      if (filtered.length > 0) {
          const dates = filtered.map(i => parseISO(i.date));
          calStart = min(dates);
          calEnd = max(dates);
      } else {
          calStart = new Date();
          calEnd = new Date();
      }
  }
  
  const days = eachDayOfInterval({ start: calStart, end: calEnd });
  
  let xOffset = 14;
  let yOffset = currentY;
  const boxSize = 6;
  const gap = 2;
  
  days.forEach((day, i) => {
     const dayStr = format(day, "yyyy-MM-dd");
     const dayIncs = filtered.filter(inc => inc.date === dayStr);
     
     let fillColor = [226, 232, 240]; // Empty (gray)
     
     if (dayIncs.length > 0) {
         const dayPositives = dayIncs.filter(inc => inc.intensity === 0).length;
         const dayNegatives = dayIncs.filter(inc => inc.intensity > 0);
         const totalIntensity = dayNegatives.reduce((sum, current) => sum + current.intensity, 0);
         const avgIntensity = dayNegatives.length > 0 ? totalIntensity / dayNegatives.length : 0;
         
         if (dayPositives > 0 && dayNegatives.length === 0) {
             fillColor = [34, 197, 94]; // Green (Positive override)
         } else if (avgIntensity >= 6) {
             fillColor = [244, 63, 94]; // Red (Negative)
         } else {
             fillColor = [251, 146, 60]; // Orange (Regular/Mixed)
         }
     }
     
     doc.setFillColor(fillColor[0], fillColor[1], fillColor[2]);
     doc.rect(xOffset, yOffset, boxSize, boxSize, 'F');
     
     doc.setFontSize(4);
     doc.setTextColor(255, 255, 255);
     if (fillColor[0] === 226) doc.setTextColor(100, 100, 100);
     doc.text(format(day, "d"), xOffset + 1.5, yOffset + 4);
     
     xOffset += boxSize + gap;
     if ((i + 1) % 21 === 0) { // wrap every 21 days
         xOffset = 14;
         yOffset += boxSize + gap;
     }
  });

  currentY = yOffset + boxSize + 6;
  
  // Legend
  doc.setFontSize(8);
  doc.setTextColor(0,0,0);
  doc.setFillColor(34, 197, 94); doc.rect(14, currentY, 4, 4, 'F'); doc.text("Días Positivos", 20, currentY + 3);
  doc.setFillColor(251, 146, 60); doc.rect(48, currentY, 4, 4, 'F'); doc.text("Días Regulares/Leves", 54, currentY + 3);
  doc.setFillColor(244, 63, 94); doc.rect(92, currentY, 4, 4, 'F'); doc.text("Días Difíciles", 98, currentY + 3);
  doc.setFillColor(226, 232, 240); doc.rect(126, currentY, 4, 4, 'F'); doc.text("Sin Registros", 132, currentY + 3);

  currentY += 10;

  const tableData = negatives.map((inc) => [
    format(new Date(inc.date), "dd/MM/yyyy"),
    inc.time,
    inc.situation,
    `${inc.intensity}/10`,
    inc.location,
    inc.activity,
    `${inc.duration} min`
  ])

  autoTable(doc, {
    startY: currentY,
    head: [["Día", "Hora", "Situación", "Intens.", "Lugar", "Actividad", "Duración"]],
    body: tableData,
    theme: "striped",
    headStyles: { fillColor: [20, 184, 166] }, // Primary-500 color
    styles: { fontSize: 10, cellPadding: 4 },
  })

  doc.save(`registro_${format(new Date(), "yyyyMMdd")}.pdf`)
}
