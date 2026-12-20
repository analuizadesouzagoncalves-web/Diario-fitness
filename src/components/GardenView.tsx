import React, { useMemo, useState } from 'react';
import { ArrowLeft, ChevronLeft, ChevronRight } from 'lucide-react';
import { FlowerVariant, GardenDay, UserFitnessData } from '../types/fitness';
import {
  buildGardenDays,
  formatDateCompactPt,
  formatDateShortPt,
  formatMonthYearPt,
} from '../utils/format';

interface GardenViewProps {
  data: UserFitnessData;
  onSelectDateInCalendar: (date: string) => void;
  onBackHome: () => void;
}

const PixelFlower: React.FC<{ variant: FlowerVariant; size?: number }> = ({
  variant,
  size = 16,
}) => {
  // Hand-crafted crisp 16x16 pastel pixel-art flower sprites
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      className="pixelated block"
      aria-hidden="true"
    >
      {/* Stem & leaves */}
      <rect x="7" y="9" width="2" height="6" fill="#639673" />
      <rect x="5" y="12" width="2" height="1" fill="#7AB08A" />
      <rect x="4" y="11" width="2" height="1" fill="#7AB08A" />
      <rect x="9" y="11" width="2" height="1" fill="#7AB08A" />
      <rect x="10" y="10" width="2" height="1" fill="#7AB08A" />

      {variant === 'tulip_pink' && (
        <>
          <rect x="5" y="3" width="1" height="2" fill="#E37B9E" />
          <rect x="7" y="2" width="2" height="2" fill="#F29EBC" />
          <rect x="10" y="3" width="1" height="2" fill="#E37B9E" />
          <rect x="5" y="5" width="6" height="4" fill="#F29EBC" />
          <rect x="6" y="4" width="4" height="2" fill="#FAD0DF" />
          <rect x="6" y="8" width="4" height="1" fill="#DC6D93" />
        </>
      )}
      {variant === 'lavender' && (
        <>
          <rect x="7" y="1" width="2" height="2" fill="#BFA8EE" />
          <rect x="6" y="3" width="4" height="2" fill="#A98CE4" />
          <rect x="6" y="5" width="4" height="2" fill="#C9B7F2" />
          <rect x="7" y="7" width="2" height="2" fill="#9270D2" />
          <rect x="5" y="4" width="1" height="1" fill="#DFD3FA" />
          <rect x="10" y="6" width="1" height="1" fill="#DFD3FA" />
        </>
      )}
      {variant === 'daisy' && (
        <>
          <rect x="6" y="2" width="4" height="2" fill="#FFFFFF" />
          <rect x="4" y="4" width="8" height="4" fill="#FFFFFF" />
          <rect x="6" y="8" width="4" height="2" fill="#F6EEF3" />
          <rect x="6" y="4" width="4" height="4" fill="#F6D172" />
          <rect x="7" y="5" width="2" height="2" fill="#E7B345" />
        </>
      )}
      {variant === 'rose_blossom' && (
        <>
          <rect x="5" y="3" width="6" height="6" fill="#EB82A6" />
          <rect x="4" y="4" width="8" height="4" fill="#F5A6C1" />
          <rect x="6" y="4" width="4" height="4" fill="#C95B84" />
          <rect x="7" y="5" width="2" height="2" fill="#FAD2E0" />
        </>
      )}
      {variant === 'buttercup' && (
        <>
          <rect x="6" y="2" width="4" height="2" fill="#FCE38A" />
          <rect x="4" y="4" width="8" height="4" fill="#FFEBA3" />
          <rect x="6" y="8" width="4" height="2" fill="#F4C95D" />
          <rect x="7" y="5" width="2" height="2" fill="#E5984C" />
        </>
      )}
      {variant === 'cosmos' && (
        <>
          <rect x="6" y="2" width="4" height="2" fill="#E6C9F7" />
          <rect x="3" y="4" width="10" height="3" fill="#DCAFE8" />
          <rect x="5" y="7" width="6" height="2" fill="#F0BBD1" />
          <rect x="7" y="5" width="2" height="2" fill="#F7D372" />
        </>
      )}
    </svg>
  );
};

export const GardenView: React.FC<GardenViewProps> = ({
  data,
  onSelectDateInCalendar,
  onBackHome,
}) => {
  const [viewMode, setViewMode] = useState<'general' | 'monthly'>('general');
  const today = new Date();
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth());
  const [hoveredFlower, setHoveredFlower] = useState<GardenDay | null>(null);

  const allGardenDays = useMemo(() => buildGardenDays(data), [data]);
  const monthPrefix = `${year}-${String(month + 1).padStart(2, '0')}`;
  const monthlyGardenDays = useMemo(
    () => allGardenDays.filter((d) => d.date.startsWith(monthPrefix)),
    [allGardenDays, monthPrefix]
  );

  const visibleDays = viewMode === 'general' ? allGardenDays : monthlyGardenDays;

  // Compute deterministic meadow positions for flowers
  const positionedFlowers = useMemo(() => {
    const slots = Math.max(visibleDays.length, 1);
    return visibleDays.map((day, i) => {
      const cols = Math.min(8, Math.max(4, Math.ceil(Math.sqrt(slots * 1.8))));
      const col = i % cols;
      const row = Math.floor(i / cols);
      const totalRows = Math.ceil(slots / cols);
      const xPct = 10 + ((col + 0.5) / cols) * 80 + ((i * 17) % 5) - 2;
      const yPct = 52 + ((row + 0.45) / Math.max(totalRows, 1)) * 38;
      return { day, xPct: Math.min(91, Math.max(8, xPct)), yPct: Math.min(92, Math.max(48, yPct)) };
    });
  }, [visibleDays]);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 pt-6 pb-10">
      <div className="flex items-center justify-between gap-3 mb-6">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onBackHome}
            className="w-10 h-10 rounded-full bg-white border border-[#EFE3EA] flex items-center justify-center text-[#5E4E5B] hover:border-[#9BC4AB] transition-colors shrink-0"
            aria-label="Voltar"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#3B2D39]">
              Meu jardim
            </h1>
            <p className="text-xs sm:text-sm text-[#6E5D6B]">
              Cada dia com atividade registrada faz uma nova flor nascer.
            </p>
          </div>
        </div>
      </div>

      {/* In-place Toggle */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-5">
        <div className="flex items-center gap-1 p-1 bg-[#EFF7F2] rounded-2xl w-fit">
          <button
            type="button"
            onClick={() => setViewMode('general')}
            className={`px-4 py-2 rounded-xl text-sm font-medium transition-colors min-h-[40px] whitespace-nowrap ${
              viewMode === 'general'
                ? 'bg-white text-[#4F7E63] shadow-sm'
                : 'text-[#5E7366] hover:text-[#3B2D39]'
            }`}
          >
            Jardim geral
          </button>
          <button
            type="button"
            onClick={() => setViewMode('monthly')}
            className={`px-4 py-2 rounded-xl text-sm font-medium transition-colors min-h-[40px] whitespace-nowrap ${
              viewMode === 'monthly'
                ? 'bg-white text-[#4F7E63] shadow-sm'
                : 'text-[#5E7366] hover:text-[#3B2D39]'
            }`}
          >
            Jardim mensal
          </button>
        </div>

        {viewMode === 'monthly' && (
          <div className="flex items-center gap-2 bg-white rounded-2xl border border-[#EFE3EA] px-2 py-1 w-fit">
            <button
              type="button"
              onClick={() => {
                if (month === 0) {
                  setMonth(11);
                  setYear((y) => y - 1);
                } else setMonth((m) => m - 1);
              }}
              className="w-9 h-9 rounded-xl hover:bg-[#EFF7F2] flex items-center justify-center text-[#5E4E5B]"
              aria-label="Mês anterior"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-sm font-medium text-[#3B2D39] min-w-[130px] text-center">
              {formatMonthYearPt(year, month)}
            </span>
            <button
              type="button"
              onClick={() => {
                if (month === 11) {
                  setMonth(0);
                  setYear((y) => y + 1);
                } else setMonth((m) => m + 1);
              }}
              className="w-9 h-9 rounded-xl hover:bg-[#EFF7F2] flex items-center justify-center text-[#5E4E5B]"
              aria-label="Próximo mês"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {/* Pixel-art Garden Canvas */}
      <div className="relative rounded-3xl overflow-hidden border-2 border-[#DCEAD9] shadow-[0_14px_34px_-18px_rgba(94,145,116,0.3)] bg-[#E7F4FA]">
        <div className="relative w-full aspect-[16/10] sm:aspect-[16/8.5] overflow-hidden select-none">
          {/* Crisp Pixel Sky, Sun, Clouds & Meadow */}
          <svg
            viewBox="0 0 160 90"
            preserveAspectRatio="none"
            shapeRendering="crispEdges"
            className="absolute inset-0 w-full h-full pixelated"
            aria-hidden="true"
          >
            {/* Sky gradient bands */}
            <rect x="0" y="0" width="160" height="14" fill="#DCEFF9" />
            <rect x="0" y="14" width="160" height="14" fill="#E7F5FB" />
            <rect x="0" y="28" width="160" height="14" fill="#F3FAFC" />

            {/* Soft Pixel Sun */}
            <rect x="128" y="8" width="14" height="14" fill="#FFF2B8" />
            <rect x="130" y="6" width="10" height="18" fill="#FFF2B8" />
            <rect x="126" y="10" width="18" height="10" fill="#FFF2B8" />
            <rect x="130" y="10" width="10" height="10" fill="#FFE68C" />

            {/* Pixel Clouds */}
            <g fill="#FFFFFF">
              <rect x="14" y="11" width="18" height="5" />
              <rect x="18" y="8" width="10" height="4" />
              <rect x="12" y="13" width="22" height="4" />
            </g>
            <g fill="#FFFFFF" opacity="0.92">
              <rect x="68" y="16" width="22" height="4" />
              <rect x="72" y="13" width="12" height="4" />
            </g>
            <g fill="#FFFFFF" opacity="0.88">
              <rect x="100" y="8" width="14" height="3" />
              <rect x="103" y="6" width="8" height="3" />
            </g>

            {/* Distant Pastel Hills */}
            <rect x="0" y="36" width="54" height="10" fill="#D4EAD9" />
            <rect x="12" y="33" width="30" height="4" fill="#D4EAD9" />
            <rect x="92" y="35" width="68" height="11" fill="#CCE5D3" />
            <rect x="110" y="32" width="36" height="4" fill="#CCE5D3" />

            {/* Cute Pixel Wooden Fence */}
            <rect x="0" y="39" width="160" height="2" fill="#E6D2C0" />
            <rect x="0" y="42" width="160" height="2" fill="#D8BFA8" />
            {Array.from({ length: 16 }).map((_, idx) => (
              <rect key={idx} x={4 + idx * 10} y={36} width="2" height="9" fill="#C9AD94" />
            ))}

            {/* Meadow Grass */}
            <rect x="0" y="42" width="160" height="18" fill="#CBE7CE" />
            <rect x="0" y="60" width="160" height="16" fill="#C0E0C4" />
            <rect x="0" y="76" width="160" height="14" fill="#B6D8BA" />

            {/* Subtle Decorative Grass Blades & Pebbles */}
            {[
              [8, 50], [22, 66], [38, 48], [56, 78], [74, 54],
              [92, 72], [116, 49], [134, 68], [148, 56], [46, 82],
              [84, 84], [126, 82], [16, 80],
            ].map(([gx, gy], i) => (
              <g key={i} fill="#9BC4A2">
                <rect x={gx} y={gy} width="1" height="2" />
                <rect x={gx + 2} y={gy + 1} width="1" height="2" />
              </g>
            ))}
            {[
              [30, 56], [104, 62], [62, 68], [140, 76],
            ].map(([px, py], i) => (
              <rect key={i} x={px} y={py} width="3" height="2" fill="#E3DCD7" />
            ))}
          </svg>

          {/* Interactive Flowers */}
          {positionedFlowers.map(({ day, xPct, yPct }) => (
            <button
              key={day.date}
              type="button"
              onClick={() => onSelectDateInCalendar(day.date)}
              onMouseEnter={() => setHoveredFlower(day)}
              onMouseLeave={() => setHoveredFlower(null)}
              onFocus={() => setHoveredFlower(day)}
              onBlur={() => setHoveredFlower(null)}
              style={{ left: `${xPct}%`, top: `${yPct}%` }}
              className="absolute -translate-x-1/2 -translate-y-full p-1 rounded-xl transition-transform duration-150 hover:scale-125 focus:scale-125 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C95B84]"
              aria-label={`Ver atividades de ${formatDateShortPt(day.date)}`}
              title={`${formatDateShortPt(day.date)} — toque para abrir no calendário`}
            >
              <PixelFlower variant={day.flowerVariant} size={viewMode === 'monthly' ? 38 : 34} />
            </button>
          ))}

          {/* Gentle empty state message overlaid softly */}
          {visibleDays.length === 0 && (
            <div className="absolute inset-x-0 bottom-5 flex justify-center px-4">
              <div className="bg-white/90 backdrop-blur-sm rounded-2xl px-4 py-2.5 text-center border border-[#EFE3EA] shadow-sm">
                <p className="text-xs font-medium text-[#4F7E63]">
                  Seu gramado está pronto para florescer.
                </p>
                <p className="text-[11px] text-[#6E5D6B]">
                  {viewMode === 'monthly'
                    ? 'Nenhuma atividade registrada neste mês ainda.'
                    : 'Registre uma corrida, caminhada ou treino para plantar sua primeira flor.'}
                </p>
              </div>
            </div>
          )}

          {/* Hover Tooltip */}
          {hoveredFlower && (
            <div className="absolute top-3 left-3 bg-white/95 backdrop-blur-sm rounded-2xl px-3.5 py-2 border border-[#EFE3EA] shadow-sm pointer-events-none">
              <p className="text-xs font-semibold text-[#3B2D39] tabular-nums">
                {formatDateShortPt(hoveredFlower.date)}
              </p>
              <p className="text-[11px] text-[#6E5D6B]">
                {[
                  hoveredFlower.hasCardioRun ? 'Corrida' : null,
                  hoveredFlower.hasCardioWalk ? 'Caminhada' : null,
                  hoveredFlower.hasStrength ? 'Musculação' : null,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Garden Info Strip */}
      <div className="grid grid-cols-3 gap-3 sm:gap-4 mt-5">
        <div className="bg-white rounded-2xl border border-[#EFE3EA] p-4 text-center">
          <p className="text-xs text-[#6E5D6B]">Total de flores</p>
          <p className="font-mono text-2xl font-semibold text-[#C95B84] tabular-nums mt-0.5">
            {allGardenDays.length}
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-[#EFE3EA] p-4 text-center">
          <p className="text-xs text-[#6E5D6B]">Dias com atividades</p>
          <p className="font-mono text-2xl font-semibold text-[#7C5DB8] tabular-nums mt-0.5">
            {allGardenDays.length}
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-[#EFE3EA] p-4 text-center">
          <p className="text-xs text-[#6E5D6B]">Neste mês</p>
          <p className="font-mono text-2xl font-semibold text-[#4F7E63] tabular-nums mt-0.5">
            {monthlyGardenDays.length}
          </p>
        </div>
      </div>

      {/* Clickable Dates with Records */}
      <div className="mt-5 bg-white rounded-3xl border border-[#EFE3EA] p-5 sm:p-6">
        <h2 className="font-display text-lg font-semibold text-[#3B2D39] mb-1">
          {viewMode === 'general' ? 'Datas com flores cultivadas' : `Flores em ${formatMonthYearPt(year, month)}`}
        </h2>
        <p className="text-xs text-[#6E5D6B] mb-4">
          Toque em uma flor ou data para abrir as atividades daquele dia no calendário.
        </p>

        {visibleDays.length === 0 ? (
          <p className="text-sm text-[#6E5D6B]">Nenhuma data registrada para exibir ainda.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {[...visibleDays]
              .reverse()
              .map((day) => (
                <button
                  key={day.date}
                  type="button"
                  onClick={() => onSelectDateInCalendar(day.date)}
                  className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-2xl bg-[#FFFBFD] border border-[#EFE3EA] hover:border-[#9BC4AB] transition-colors text-left"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <PixelFlower variant={day.flowerVariant} size={24} />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#3B2D39] tabular-nums">
                        {formatDateCompactPt(day.date)}
                      </p>
                      <p className="text-[11px] text-[#6E5D6B] truncate">
                        {[
                          day.hasCardioRun ? 'Corrida' : null,
                          day.hasCardioWalk ? 'Caminhada' : null,
                          day.hasStrength ? 'Musculação' : null,
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                      </p>
                    </div>
                  </div>
                  <span className="text-[11px] text-[#4F7E63] shrink-0">Ver dia</span>
                </button>
              ))}
          </div>
        )}
      </div>
    </div>
  );
};
