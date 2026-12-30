import React, { useMemo, useState } from 'react';
import { geoNaturalEarth1, geoPath } from 'd3-geo';
import { feature } from 'topojson-client';
import worldAtlas from 'world-atlas/countries-110m.json';
import type { BreakdownItem } from '../../types/admin';

interface WorldVisitorMapProps {
  countries: BreakdownItem[];
  selectedCountry: string | null;
  onSelectCountry: (countryName: string | null) => void;
}

// Common ISO-3166 numeric -> Alpha-2 / Normalized country name helper for world-atlas 110m
const NUMERIC_TO_ISO2: Record<string, string> = {
  '840': 'US',
  '826': 'GB',
  '124': 'CA',
  '276': 'DE',
  '250': 'FR',
  '586': 'PK',
  '356': 'IN',
  '784': 'AE',
  '682': 'SA',
  '036': 'AU',
  '528': 'NL',
  '702': 'SG',
  '392': 'JP',
  '076': 'BR',
  '724': 'ES',
  '380': 'IT',
  '752': 'SE',
  '792': 'TR',
  '156': 'CN',
  '410': 'KR',
  '484': 'MX',
  '360': 'ID',
  '616': 'PL',
  '756': 'CH',
  '056': 'BE',
  '578': 'NO',
  '208': 'DK',
  '246': 'FI',
  '372': 'IE',
  '554': 'NZ',
  '710': 'ZA',
  '818': 'EG',
  '566': 'NG',
  '404': 'KE',
  '032': 'AR',
  '170': 'CO',
  '608': 'PH',
  '458': 'MY',
  '764': 'TH',
  '704': 'VN',
  '050': 'BD',
};

interface GeoFeature {
  type: string;
  id?: string | number;
  properties?: { name?: string };
  geometry: unknown;
}

export const WorldVisitorMap: React.FC<WorldVisitorMapProps> = ({
  countries,
  selectedCountry,
  onSelectCountry,
}) => {
  const [hovered, setHovered] = useState<{
    name: string;
    visitors: number;
    pageViews: number;
  } | null>(null);

  const { features, pathGen } = useMemo(() => {
    const topo = worldAtlas as unknown as {
      objects: { countries: unknown };
    };
    const geojson = feature(
      topo as never,
      topo.objects.countries as never
    ) as unknown as { features: GeoFeature[] };
    const projection = geoNaturalEarth1().scale(158).translate([460, 235]);
    const generator = geoPath(projection);
    return {
      features: geojson.features.filter((f) => String(f.id) !== '010'), // exclude Antarctica
      pathGen: generator,
    };
  }, []);

  const statsLookup = useMemo(() => {
    const byCode = new Map<string, BreakdownItem>();
    const byName = new Map<string, BreakdownItem>();
    let maxVal = 1;
    for (const item of countries) {
      if (item.value > maxVal) maxVal = item.value;
      if (item.code && item.code !== 'XX') {
        byCode.set(item.code.toUpperCase(), item);
      }
      byName.set(item.name.toLowerCase(), item);
    }
    return { byCode, byName, maxVal };
  }, [countries]);

  const getFillColor = (visitors: number, isSelected: boolean): string => {
    if (isSelected) return '#0369A1';
    if (visitors <= 0) return 'var(--map-land, #E2E8F0)';
    const ratio = visitors / statsLookup.maxVal;
    if (ratio >= 0.65) return '#0284C7';
    if (ratio >= 0.3) return '#0EA5E9';
    return '#7DD3FC';
  };

  return (
    <div className="relative">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
        <span>
          {hovered ? (
            <span className="font-medium text-[#0F172A] dark:text-[#F8FAFC]">
              {hovered.name}: <span className="font-mono tabular-nums">{hovered.visitors}</span>{' '}
              visitors ({hovered.pageViews} views)
            </span>
          ) : (
            <span>Hover or click any country to inspect approximate visitor reach</span>
          )}
        </span>

        {selectedCountry && (
          <button
            type="button"
            onClick={() => onSelectCountry(null)}
            className="font-medium text-[#0284C7] hover:underline dark:text-[#38BDF8]"
          >
            Clear filter ({selectedCountry})
          </button>
        )}
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50 p-2 dark:border-sky-500/20 dark:bg-[#080D16] [--map-land:#E2E8F0] dark:[--map-land:#1E293B]">
        <svg
          viewBox="0 0 920 430"
          className="h-auto w-full select-none"
          role="img"
          aria-label="Interactive world map of visitor distribution"
        >
          {features.map((feat, idx) => {
            const numericId = String(feat.id ?? '').padStart(3, '0');
            const iso2 = NUMERIC_TO_ISO2[numericId];
            const rawName = feat.properties?.name || 'Region';
            const match =
              (iso2 && statsLookup.byCode.get(iso2)) ||
              statsLookup.byName.get(rawName.toLowerCase());
            const visitors = match?.value ?? 0;
            const pageViews = match?.secondary ?? 0;
            const isSelected = Boolean(match && selectedCountry === match.name);
            const d = pathGen(feat as never) || '';

            return (
              <path
                key={`${numericId}-${idx}`}
                d={d}
                fill={getFillColor(visitors, isSelected)}
                stroke="rgba(100, 116, 139, 0.28)"
                strokeWidth={isSelected ? 1.3 : 0.6}
                className="cursor-pointer transition-opacity duration-150 hover:opacity-80"
                onMouseEnter={() =>
                  setHovered({
                    name: match?.name || rawName,
                    visitors,
                    pageViews,
                  })
                }
                onMouseLeave={() => setHovered(null)}
                onClick={() => {
                  if (match) {
                    onSelectCountry(selectedCountry === match.name ? null : match.name);
                  }
                }}
              />
            );
          })}
        </svg>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
        <span>Approximate region-level distribution (never exact GPS or personal IP)</span>
        <div className="flex items-center gap-2">
          <span>0</span>
          <span className="h-2.5 w-4 rounded-xs bg-[#E2E8F0] dark:bg-[#1E293B]" />
          <span className="h-2.5 w-4 rounded-xs bg-[#7DD3FC]" />
          <span className="h-2.5 w-4 rounded-xs bg-[#0EA5E9]" />
          <span className="h-2.5 w-4 rounded-xs bg-[#0284C7]" />
          <span>High</span>
        </div>
      </div>
    </div>
  );
};
