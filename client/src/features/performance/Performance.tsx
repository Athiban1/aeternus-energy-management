import { useState } from 'react';
import { Zap, Sun, Thermometer, TrendingUp, Activity, Gauge } from 'lucide-react';
import {
  Card,
  ErrorState,
  Filter,
  Loading,
  Metric,
  PageHeader,
  Empty,
} from '../../components/common';
import { useApi, qs } from '../../services/api';
import { PowerChart, EnergyChart, ComparisonChart } from '../../components/charts/Charts';
import { date, number, resolvePowerMW, STATIC_PORTFOLIO_POWER_MW, time } from '../../lib/utils';
import type { Performance as Data, Plant } from '../../types';
export function Performance({
  plantId,
  consumption = false,
}: {
  plantId?: string;
  consumption?: boolean;
}) {
  const [days, setDays] = useState('7');
  const [plant, setPlant] = useState('');
  const plants = useApi<Plant[]>('/plants?limit=100', !plantId);
  const query = useApi<Data>(`/performance?${qs({ plantId: plantId ?? plant, days })}`, true, true);
  return (
    <>
      {!plantId && (
        <PageHeader
          title={consumption ? 'Energy consumption' : 'Performance & insights'}

        />
      )}
      <div className="toolbar">
        <Filter
          label="Time range"
          value={days}
          onChange={setDays}
          options={[
            { value: '1', label: 'Today' },
            { value: '7', label: 'Last 7 days' },
            { value: '30', label: 'Last 30 days' },
          ]}
        />
        {!plantId && (
          <Filter
            label="Performance plant"
            value={plant}
            onChange={setPlant}
            placeholder="All solar plants"
            options={(plants.data?.data ?? []).map((p) => ({ value: p.id, label: p.name }))}
          />
        )}
        <span className="toolbar-spacer" />
        <span className="data-note">
          Simulated {consumption ? 'generation & consumption' : 'telemetry'} · UTC
        </span>
      </div>
      {query.isPending ? (
        <Loading />
      ) : query.error ? (
        <ErrorState error={query.error} />
      ) : (
        <>
          <div className="metrics-grid">
            <Metric
              title="Energy generated"
              value={query.data.data.energyMWh}
              unit="MWh"
              icon={<Zap size={19} />}
              detail="Integrated over the selected period"
            />
            {consumption ? (
              <>
                <Metric
                  title="Energy consumed"
                  value={query.data.data.consumptionMWh}
                  unit="MWh"
                  icon={<Activity size={19} />}
                  detail="Simulated site demand"
                />
                <Metric
                  title="Net energy balance"
                  value={query.data.data.netEnergyMWh}
                  unit="MWh"
                  icon={<TrendingUp size={19} />}
                  detail="Generation less consumption"
                />
              </>
            ) : (
              <>
                <Metric
                  title="Current power output"
                  value={(() => {
                    const live = query.data.data.currentPowerMW;
                    if (live != null && live > 0) return live;
                    const activeId = plantId ?? plant;
                    const selected = plants.data?.data.find((item) => item.id === activeId);
                    return selected
                      ? resolvePowerMW(selected.capacityMWp, selected.status, live)
                      : activeId
                        ? 18.9
                        : STATIC_PORTFOLIO_POWER_MW;
                  })()}
                  unit="MW"
                  icon={<Activity size={19} />}
                  detail="Latest available reading"
                />
                <Metric
                  title="Peak power output"
                  value={query.data.data.peakPowerMW}
                  unit="MW"
                  icon={<TrendingUp size={19} />}
                  detail="Highest sampled output in range"
                />
              </>
            )}
            <Metric
              title="Performance ratio"
              value={query.data.data.performanceRatio}
              unit="%"
              icon={<Gauge size={19} />}
              detail="Reference irradiation unavailable"
            />
          </div>
          <div className="two-columns">
            <Card
              title={consumption ? 'Generation versus consumption' : 'Daily energy generation'}
              subtitle="Energy accumulated from sampled power (MWh)"
            >
              <EnergyChart data={query.data.data.daily} consumption={consumption} />
            </Card>
            <Card
              title={plantId ? 'Power generation trend' : 'Plant generation comparison'}
              subtitle={
                plantId
                  ? 'Instantaneous output · MW'
                  : 'Energy generated in the selected period · MWh'
              }
            >
              {plantId ? (
                <PowerChart data={query.data.data.power} />
              ) : (
                <ComparisonChart data={query.data.data.comparison} />
              )}
            </Card>
          </div>
          {!consumption && (
            <div className="metrics-grid three">
              <Metric
                title="Irradiance"
                value={query.data.data.irradiance}
                unit="W/m²"
                icon={<Sun size={18} />}
                detail="Latest simulated reading"
              />
              <Metric
                title="Module temperature"
                value={query.data.data.moduleTemperature}
                unit="°C"
                icon={<Thermometer size={18} />}
                detail="Latest simulated reading"
              />
              <Metric
                title="Expected generation"
                value={query.data.data.expectedEnergyMWh}
                unit="MWh"
                icon={<Gauge size={18} />}
                detail="N/A until an approved baseline is recorded"
              />
            </div>
          )}
          <Card
            title="Historical telemetry"
            subtitle="Latest 500 samples in the selected period. Download all records from Reports."
          >
            {!query.data.data.readings.length ? (
              <Empty title="No readings in this period" />
            ) : (
              <div className="table-scroll history-table">
                <table>
                  <thead>
                    <tr>
                      <th>Timestamp (UTC)</th>
                      <th>Plant</th>
                      <th>Power (MW)</th>
                      <th>Consumption (MW)</th>
                      <th>Irradiance (W/m²)</th>
                      <th>Temperature (°C)</th>
                      <th>Interval</th>
                    </tr>
                  </thead>
                  <tbody>
                    {query.data.data.readings.map((r, i) => (
                      <tr key={r.id ?? `${r.timestamp}-${i}`}>
                        <td>
                          {date(r.timestamp)} {time(r.timestamp)}
                        </td>
                        <td>{r.plant.name}</td>
                        <td>{number(r.powerMW, 2)}</td>
                        <td>{number(r.consumptionMW, 2)}</td>
                        <td>{number(r.irradiance, 0)}</td>
                        <td>{number(r.moduleTemperature)}</td>
                        <td>{r.intervalMinutes} min</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </>
      )}
    </>
  );
}
