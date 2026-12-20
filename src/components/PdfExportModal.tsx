import React, { useEffect, useState } from 'react';
import { Download, FileText, Share2, X } from 'lucide-react';
import { StrengthWorkout, UserAccount } from '../types/fitness';
import { GeneratedPdfResult, generateStrengthPdf } from '../utils/pdfExport';

interface PdfExportModalProps {
  open: boolean;
  onClose: () => void;
  user: UserAccount;
  workouts: StrengthWorkout[];
}

export const PdfExportModal: React.FC<PdfExportModalProps> = ({
  open,
  onClose,
  user,
  workouts,
}) => {
  const [pdf, setPdf] = useState<GeneratedPdfResult | null>(null);
  const [shareFeedback, setShareFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      setShareFeedback(null);
      return;
    }
    const generated = generateStrengthPdf(user, workouts);
    setPdf(generated);
    return () => {
      URL.revokeObjectURL(generated.url);
    };
  }, [open, user, workouts]);

  if (!open || !pdf) return null;

  const handleDownload = () => {
    const a = document.createElement('a');
    a.href = pdf.url;
    a.download = pdf.fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  const handleShare = async () => {
    setShareFeedback(null);
    const file = new File([pdf.blob], pdf.fileName, { type: 'application/pdf' });
    try {
      if (navigator.share && (!navigator.canShare || navigator.canShare({ files: [file] }))) {
        await navigator.share({
          title: 'Histórico completo de musculação',
          text: `Meu histórico de musculação no Florescer (${pdf.totalWorkouts} treinos).`,
          files: [file],
        });
        setShareFeedback('Arquivo compartilhado.');
      } else {
        handleDownload();
        setShareFeedback('Seu navegador não oferece compartilhamento direto. O PDF foi baixado para você enviar por outro aplicativo.');
      }
    } catch {
      setShareFeedback('Compartilhamento cancelado.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#3B2D39]/40 backdrop-blur-sm p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Exportar histórico em PDF"
    >
      <div className="bg-white rounded-3xl w-full max-w-3xl max-h-[92vh] flex flex-col shadow-xl border border-[#EFE3EA] overflow-hidden">
        <div className="flex items-center justify-between gap-4 px-5 py-4 bg-[#FDF3F7] border-b border-[#EFE3EA]">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-white flex items-center justify-center text-[#C95B84] shrink-0">
              <FileText className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-lg font-semibold text-[#3B2D39] truncate">
                Histórico completo de musculação
              </h2>
              <p className="text-xs text-[#6E5D6B] tabular-nums">
                {pdf.totalWorkouts} {pdf.totalWorkouts === 1 ? 'treino' : 'treinos'} · {pdf.distinctExercises} exercícios distintos · {pdf.periodLabel}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-10 h-10 rounded-full flex items-center justify-center text-[#6E5D6B] hover:bg-white transition-colors shrink-0"
            aria-label="Fechar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 bg-[#F7F3F9] p-3 sm:p-4 overflow-hidden min-h-[320px]">
          <iframe
            src={pdf.url}
            title="Pré-visualização do PDF"
            className="w-full h-full min-h-[320px] rounded-2xl bg-white border border-[#EFE3EA]"
          />
        </div>

        <div className="px-5 py-4 bg-white border-t border-[#EFE3EA] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="text-xs text-[#6E5D6B] min-w-0">
            {shareFeedback ?? `Arquivo independente: ${pdf.fileName}`}
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={handleShare}
              className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#F6F2FD] text-[#7C5DB8] hover:bg-[#EAE2FA] text-sm font-medium transition-colors whitespace-nowrap min-h-[44px]"
            >
              <Share2 className="w-4 h-4" />
              Compartilhar
            </button>
            <button
              onClick={handleDownload}
              className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#C95B84] text-white hover:bg-[#B1466F] text-sm font-medium transition-colors whitespace-nowrap min-h-[44px]"
            >
              <Download className="w-4 h-4" />
              Salvar PDF
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
