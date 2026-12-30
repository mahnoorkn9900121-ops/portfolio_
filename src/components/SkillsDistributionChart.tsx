import React from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { ThemeMode } from '../hooks/useLocalStorage';
import type { CmsSkillCategory } from '../types/cms';
import { playClickSound } from '../utils/soundEffects';

const CHART_BAR_COLORS = [
  '#0EA5E9',
  '#14B8A6',
  '#38BDF8',
  '#0284C7',
  '#2DD4BF',
  '#0369A1',
  '#06B6D4',
];

export interface SkillChartDatum {
  id: string;
  name: string;
  skills: number;
  fullTitle: string;
}

interface SkillsDistributionChartProps {
  chartData: SkillChartDatum[];
  theme: ThemeMode;
  reducedMotion: boolean;
  totalSkillsCount: number;
  inspectedChartCategory: CmsSkillCategory | null;
  onSelectChartCategory: (catId: string) => void;
  onOpenCategoryInCarousel: (catId: string) => void;
}

export const SkillsDistributionChart: React.FC<SkillsDistributionChartProps> = ({
  chartData,
  theme,
  reducedMotion,
  totalSkillsCount,
  inspectedChartCategory,
  onSelectChartCategory,
  onOpenCategoryInCarousel,
}) => {
  return (
    <div data-skill-chart-panel className="studio-card mt-8 rounded-2xl p-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-display text-lg font-bold text-[#0F172A] dark:text-white">
            Capability Coverage by Engineering Domain
          </h3>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Real count of curated skills documented per domain — click any bar to inspect its stack
          </p>
        </div>
        <span className="font-mono text-xs tabular-nums text-[#0369A1] dark:text-[#7DD3FC]">
          {totalSkillsCount} total tools &amp; concepts
        </span>
      </div>

      <div className="h-80 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} margin={{ top: 10, right: 16, left: -12, bottom: 24 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(14,165,233,0.16)" />
            <XAxis
              dataKey="name"
              tick={{ fontSize: 11, fill: theme === 'dark' ? '#94a3b8' : '#334155' }}
              angle={-15}
              textAnchor="end"
              height={54}
            />
            <YAxis
              allowDecimals={false}
              tick={{ fontSize: 11, fill: theme === 'dark' ? '#94a3b8' : '#334155' }}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: theme === 'dark' ? '#0C121E' : '#FFFFFF',
                border: '1px solid rgba(14,165,233,0.3)',
                borderRadius: '10px',
                color: theme === 'dark' ? '#fff' : '#0F172A',
                fontSize: '12px',
              }}
            />
            <Bar
              dataKey="skills"
              name="Capabilities"
              radius={[6, 6, 0, 0]}
              isAnimationActive={!reducedMotion}
              className="cursor-pointer"
              onClick={(data) => {
                const catId = data?.payload?.id as string | undefined;
                if (catId) {
                  playClickSound();
                  onSelectChartCategory(catId);
                }
              }}
            >
              {chartData.map((entry, idx) => {
                const isActiveBar =
                  !inspectedChartCategory || inspectedChartCategory.id === entry.id;
                return (
                  <Cell
                    key={entry.name}
                    fill={CHART_BAR_COLORS[idx % CHART_BAR_COLORS.length]}
                    fillOpacity={isActiveBar ? 1 : 0.4}
                  />
                );
              })}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {inspectedChartCategory && (
        <div className="mt-5 border-t border-slate-200/80 pt-4 dark:border-sky-500/15">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-wider text-[#0369A1] dark:text-[#7DD3FC]">
                Selected Domain · {inspectedChartCategory.items.length} skills
              </p>
              <h4 className="mt-0.5 font-display text-sm font-bold text-[#0F172A] dark:text-white">
                {inspectedChartCategory.title}
              </h4>
            </div>
            <button
              type="button"
              onClick={() => {
                playClickSound();
                onOpenCategoryInCarousel(inspectedChartCategory.id);
              }}
              className="font-mono text-xs font-semibold text-[#0369A1] transition-colors hover:text-[#0EA5E9] dark:text-[#38BDF8]"
            >
              View Category Skills →
            </button>
          </div>
          <p className="mt-2 text-xs text-slate-600 dark:text-slate-400">
            {inspectedChartCategory.items.map((item) => item.name).join(' · ')}
          </p>
        </div>
      )}
    </div>
  );
};

export default SkillsDistributionChart;
