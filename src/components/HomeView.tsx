import React from 'react';
import { ChevronRight } from 'lucide-react';
import { UserAccount } from '../types/fitness';
import { formatDateLongPt, getGreeting, getTodayKey } from '../utils/format';

interface HomeViewProps {
  user: UserAccount;
  onOpenCardio: () => void;
  onOpenStrength: () => void;
  onOpenGarden: () => void;
}

const RUN_IMG = '/src/assets/images/home_run_icon_1797786892750.jpg';
const STRENGTH_IMG = '/src/assets/images/home_strength_icon_1797786892596.jpg';
const GARDEN_IMG = '/src/assets/images/home_garden_icon_1797786893328.jpg';

export const HomeView: React.FC<HomeViewProps> = ({
  user,
  onOpenCardio,
  onOpenStrength,
  onOpenGarden,
}) => {
  const firstName = user.name.trim().split(' ')[0] || user.name;
  const todayText = formatDateLongPt(getTodayKey());

  const areas = [
    {
      id: 'cardio',
      title: 'Corrida e caminhada',
      description: 'Registre manualmente ou acompanhe pelo GPS, consulte seu histórico e estatísticas.',
      image: RUN_IMG,
      alt: 'Ilustração delicada de tênis de corrida rosa com lavanda',
      bg: 'bg-[#FFF7FA]',
      hoverBorder: 'hover:border-[#E48BAE]',
      accent: 'text-[#C95B84]',
      onClick: onOpenCardio,
      isPixel: false,
    },
    {
      id: 'strength',
      title: 'Musculação',
      description: 'Monte seus treinos livres, explore os 204 exercícios e acompanhe cada série.',
      image: STRENGTH_IMG,
      alt: 'Ilustração delicada de halter rosa pastel com flores lilás',
      bg: 'bg-[#F8F5FD]',
      hoverBorder: 'hover:border-[#B79CED]',
      accent: 'text-[#7C5DB8]',
      onClick: onOpenStrength,
      isPixel: false,
    },
    {
      id: 'garden',
      title: 'Meu jardim',
      description: 'Veja as flores em pixel art cultivadas em cada dia com atividade registrada.',
      image: GARDEN_IMG,
      alt: 'Jardim em pixel art com flores rosa, lilás e margarida',
      bg: 'bg-[#F4F9F6]',
      hoverBorder: 'hover:border-[#9BC4AB]',
      accent: 'text-[#4F7E63]',
      onClick: onOpenGarden,
      isPixel: true,
    },
  ];

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-8 sm:pt-12 pb-8">
      <header className="mb-8 sm:mb-12">
        <p className="text-sm text-[#7E6D7B]">{todayText}</p>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#3B2D39] mt-1 tracking-tight">
          {getGreeting()}, {firstName}
        </h1>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-6">
        {areas.map((area) => (
          <button
            key={area.id}
            type="button"
            onClick={area.onClick}
            className={`group text-left bg-white rounded-3xl border border-[#EFE3EA] ${area.hoverBorder} p-5 sm:p-6 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_14px_32px_-16px_rgba(59,45,57,0.16)] flex flex-col`}
          >
            <div
              className={`w-full aspect-square rounded-2xl ${area.bg} overflow-hidden mb-5 flex items-center justify-center`}
            >
              <img
                src={area.image}
                alt={area.alt}
                referrerPolicy="no-referrer"
                className={`w-full h-full object-cover transition-transform duration-300 group-hover:scale-105 ${
                  area.isPixel ? 'pixelated' : ''
                }`}
              />
            </div>

            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="font-display text-xl font-semibold text-[#3B2D39]">
                  {area.title}
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-[#6E5D6B]">
                  {area.description}
                </p>
              </div>
              <span
                className={`w-9 h-9 rounded-full bg-[#FAF6F8] flex items-center justify-center shrink-0 ${area.accent} transition-transform duration-200 group-hover:translate-x-0.5`}
              >
                <ChevronRight className="w-4 h-4" />
              </span>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
};
