import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { StrengthWorkout, UserAccount } from '../types/fitness';
import { formatDateShortPt } from './format';

export interface GeneratedPdfResult {
  blob: Blob;
  url: string;
  fileName: string;
  totalWorkouts: number;
  distinctExercises: number;
  muscleGroups: string[];
  periodLabel: string;
}

const ROSE_RGB: [number, number, number] = [201, 91, 132];
const LILAC_RGB: [number, number, number] = [124, 93, 184];
const BLUSH_BG: [number, number, number] = [253, 243, 247];
const LILAC_BG: [number, number, number] = [246, 242, 253];
const INK_RGB: [number, number, number] = [59, 45, 57];
const MUTED_RGB: [number, number, number] = [110, 93, 107];
const LINE_RGB: [number, number, number] = [235, 220, 229];

export function generateStrengthPdf(
  user: UserAccount,
  workouts: StrengthWorkout[]
): GeneratedPdfResult {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 15;

  const sorted = [...workouts].sort((a, b) => {
    const cmp = a.date.localeCompare(b.date);
    if (cmp !== 0) return cmp;
    return (a.startTime || '').localeCompare(b.startTime || '');
  });

  const exerciseSet = new Set<string>();
  const groupSet = new Set<string>();
  for (const w of sorted) {
    for (const ex of w.exercises) {
      exerciseSet.add(ex.exerciseName);
      groupSet.add(ex.muscleGroup);
    }
  }
  const muscleGroups = Array.from(groupSet).sort((a, b) => a.localeCompare(b, 'pt-BR'));
  const periodLabel =
    sorted.length > 0
      ? `${formatDateShortPt(sorted[0].date)} a ${formatDateShortPt(sorted[sorted.length - 1].date)}`
      : 'Sem treinos registrados';

  // Soft decorative header banner
  doc.setFillColor(...BLUSH_BG);
  doc.roundedRect(margin, 14, pageWidth - margin * 2, 42, 4, 4, 'F');
  doc.setDrawColor(...LINE_RGB);
  doc.setLineWidth(0.3);
  doc.roundedRect(margin, 14, pageWidth - margin * 2, 42, 4, 4, 'S');

  // Subtle botanical petal accents
  doc.setFillColor(246, 200, 217);
  doc.circle(pageWidth - margin - 14, 26, 5, 'F');
  doc.setFillColor(220, 206, 245);
  doc.circle(pageWidth - margin - 22, 32, 3.5, 'F');
  doc.setFillColor(246, 200, 217);
  doc.circle(pageWidth - margin - 11, 36, 2.5, 'F');

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(...LILAC_RGB);
  doc.text('Florescer · Diário pessoal de atividades físicas', margin + 8, 25);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(19);
  doc.setTextColor(...ROSE_RGB);
  doc.text('Histórico completo de musculação', margin + 8, 35);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(...INK_RGB);
  doc.text(`Conta: ${user.name} (${user.email})`, margin + 8, 43);

  doc.setFontSize(9);
  doc.setTextColor(...MUTED_RGB);
  const generatedStr = new Date().toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
  doc.text(`Gerado em ${generatedStr}  ·  Período: ${periodLabel}`, margin + 8, 49.5);

  // Summary strip
  let cursorY = 64;
  const boxW = (pageWidth - margin * 2 - 8) / 3;
  const stats = [
    { label: 'Treinos registrados', value: String(sorted.length) },
    { label: 'Exercícios distintos', value: String(exerciseSet.size) },
    { label: 'Grupos musculares', value: String(muscleGroups.length) },
  ];

  stats.forEach((st, idx) => {
    const x = margin + idx * (boxW + 4);
    doc.setFillColor(...LILAC_BG);
    doc.roundedRect(x, cursorY, boxW, 20, 3, 3, 'F');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...MUTED_RGB);
    doc.text(st.label, x + 5, cursorY + 7);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.setTextColor(...LILAC_RGB);
    doc.text(st.value, x + 5, cursorY + 15);
  });

  cursorY += 27;

  if (muscleGroups.length > 0) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(...INK_RGB);
    doc.text('Grupos musculares presentes no histórico:', margin, cursorY);
    cursorY += 5;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(...MUTED_RGB);
    const wrappedGroups = doc.splitTextToSize(muscleGroups.join(' · '), pageWidth - margin * 2);
    doc.text(wrappedGroups, margin, cursorY);
    cursorY += wrappedGroups.length * 4.5 + 5;
  }

  // Chronological sessions
  if (sorted.length === 0) {
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(11);
    doc.setTextColor(...MUTED_RGB);
    doc.text(
      'Ainda não há treinos de musculação registrados nesta conta.',
      margin,
      cursorY + 10
    );
  } else {
    doc.setDrawColor(...LINE_RGB);
    doc.setLineWidth(0.4);
    doc.line(margin, cursorY, pageWidth - margin, cursorY);
    cursorY += 8;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(...INK_RGB);
    doc.text('Detalhamento cronológico das sessões', margin, cursorY);
    cursorY += 6;

    sorted.forEach((workout, wIdx) => {
      if (cursorY > 250) {
        doc.addPage();
        cursorY = 18;
      }

      // Session header strip
      doc.setFillColor(...BLUSH_BG);
      doc.roundedRect(margin, cursorY, pageWidth - margin * 2, 10, 2, 2, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.setTextColor(...ROSE_RGB);
      const timeRange = workout.endTime
        ? `${workout.startTime} - ${workout.endTime}`
        : workout.startTime;
      doc.text(
        `Sessão ${wIdx + 1}  ·  ${formatDateShortPt(workout.date)}  ·  ${timeRange}`,
        margin + 4,
        cursorY + 6.5
      );
      cursorY += 12.5;

      if (workout.notes && workout.notes.trim()) {
        doc.setFont('helvetica', 'italic');
        doc.setFontSize(8.5);
        doc.setTextColor(...MUTED_RGB);
        const noteLines = doc.splitTextToSize(`Observação do treino: ${workout.notes.trim()}`, pageWidth - margin * 2 - 4);
        doc.text(noteLines, margin + 2, cursorY + 2);
        cursorY += noteLines.length * 4 + 3;
      }

      workout.exercises.forEach((ex) => {
        if (cursorY > 256) {
          doc.addPage();
          cursorY = 18;
        }

        const rows = ex.sets.map((s) => [
          `Série ${s.setNumber}`,
          `${s.reps} repetições`,
          ex.requiresLoad
            ? s.loadKg !== undefined && s.loadKg !== null
              ? `${s.loadKg.toLocaleString('pt-BR')} kg`
              : '—'
            : 'Peso corporal',
          ex.notes?.trim() ? ex.notes.trim() : '—',
        ]);

        autoTable(doc, {
          startY: cursorY,
          margin: { left: margin, right: margin },
          head: [
            [
              {
                content: `${ex.exerciseName}  ·  ${ex.muscleGroup} (${ex.sets.length} ${ex.sets.length === 1 ? 'série' : 'séries'})`,
                colSpan: 4,
                styles: {
                  fillColor: LILAC_BG,
                  textColor: LILAC_RGB,
                  fontStyle: 'bold',
                  fontSize: 9,
                },
              },
            ],
            ['Série', 'Repetições', 'Carga', 'Observações'],
          ],
          body: rows.length > 0 ? rows : [['—', 'Sem séries', '—', ex.notes?.trim() || '—']],
          theme: 'grid',
          styles: {
            font: 'helvetica',
            fontSize: 8.5,
            textColor: INK_RGB,
            lineColor: LINE_RGB,
            lineWidth: 0.25,
            cellPadding: 2.3,
          },
          headStyles: {
            fillColor: [252, 248, 250],
            textColor: MUTED_RGB,
            fontStyle: 'bold',
            fontSize: 8,
          },
          columnStyles: {
            0: { cellWidth: 22 },
            1: { cellWidth: 30 },
            2: { cellWidth: 30 },
            3: { cellWidth: 'auto' },
          },
          didDrawPage: (data) => {
            if (data.cursor) {
              cursorY = data.cursor.y;
            }
          },
        });

        const finalY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY;
        cursorY = (finalY ?? cursorY + 20) + 4;
      });

      cursorY += 4;
    });
  }

  // Page numbering footer on every page
  const pageCount = doc.getNumberOfPages();
  for (let p = 1; p <= pageCount; p++) {
    doc.setPage(p);
    const pageHeight = doc.internal.pageSize.getHeight();
    doc.setDrawColor(...LINE_RGB);
    doc.setLineWidth(0.25);
    doc.line(margin, pageHeight - 13, pageWidth - margin, pageHeight - 13);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...MUTED_RGB);
    doc.text('Florescer · Histórico individual de musculação', margin, pageHeight - 8.5);
    doc.text(
      `Página ${p} de ${pageCount}`,
      pageWidth - margin,
      pageHeight - 8.5,
      { align: 'right' }
    );
  }

  const blob = doc.output('blob');
  const url = URL.createObjectURL(blob);
  const safeName = user.name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-');
  const dateStamp = new Date().toISOString().slice(0, 10);
  const fileName = `historico-musculacao-${safeName || 'usuario'}-${dateStamp}.pdf`;

  return {
    blob,
    url,
    fileName,
    totalWorkouts: sorted.length,
    distinctExercises: exerciseSet.size,
    muscleGroups,
    periodLabel,
  };
}
