import { Link } from 'react-router-dom';
import { Sun, Zap, Activity, Boxes, Bell, CheckCircle2, WifiOff, Wrench } from 'lucide-react';
import {
  Badge,
  Card,
  Empty,
  ErrorState,
  Loading,
  Metric,
  PageHeader,
} from '../../components/common';
import { Button } from '../../components/ui/button';
import { useApi } from '../../services/api';
import { PowerChart, EnergyChart, ComparisonChart } from '../../components/charts/Charts';
import { date, label } from '../../lib/utils';
import type { Dashboard as Data } from '../../types';
export function Dashboard() {
  const query = useApi<Data>('/dashboard', true, true);
  if (query.isPending) return <Loading />;
  if (query.error) return <ErrorState error={query.error} retry={() => void query.refetch()} />;
  const d = query.data.data;
  return (
    <>
      <PageHeader
        title="Portfolio overview"
        description="Your solar operations, in focus. Monitor generation and act on what needs attention."
        action={
          <Button asChild variant="outline">
            <Link to="/plants">
              <Sun size={16} /> View solar plants
            </Link>
          </Button>
        }
      />
      <div className="metrics-grid">
        <Metric
          title="Total solar plants"
          value={d.totalPlants}
          icon={<Sun size={19} />}
          detail={`${d.operationalPlants} facilities operational`}
        />
        <Metric
          title="Installed capacity"
          value={d.capacityMWp}
          unit="MWp"
          icon={<Boxes size={19} />}
          detail="Total nameplate capacity"
        />
        <Metric
          title="Current power output"
          value={d.currentPowerMW}
          unit="MW"
          icon={<Activity size={19} />}
          detail="Latest simulated samples"
        />
        <Metric
          title="Energy generated today"
          value={d.todayEnergyMWh}
          unit="MWh"
          icon={<Zap size={19} />}
          detail="Integrated generation · UTC day"
        />
      </div>
      <div className="status-strip">
        <span>
          <CheckCircle2 size={17} />
          <strong>{d.operationalPlants}</strong> Operational plants
        </span>
        <span>
          <WifiOff size={17} />
          <strong>{d.offlinePlants}</strong> Offline plants
        </span>
        <span>
          <Wrench size={17} />
          <strong>{d.maintenanceAssets}</strong> Assets in maintenance
        </span>
        <Link to="/alerts">
          <Bell size={17} />
          <strong>{d.criticalAlerts}</strong> Active critical alerts
        </Link>
      </div>
      <div className="two-columns">
        <Card
          title="Today's power generation"
          subtitle="Portfolio output · MW · simulated telemetry"
          action={<span className="count-pill">Today · UTC</span>}
        >
          <PowerChart data={d.dailyPower} />
        </Card>
        <Card title="Weekly energy generation" subtitle="Total generation by day · MWh">
          <EnergyChart data={d.weeklyEnergy} />
        </Card>
      </div>
      <div className="two-columns">
        <Card title="Generation by plant" subtitle="Energy generated today · MWh">
          <ComparisonChart data={d.plantComparison} />
        </Card>
        <Card
          title="Plant operational status"
          subtitle="Current status across your registered facilities"
        >
          <div className="status-distribution">
            {d.statusDistribution.map((s) => (
              <div key={s.name}>
                <div>
                  <Badge value={s.name} />
                  <strong>
                    {s.value} <small>plants</small>
                  </strong>
                </div>
                <div className="progress-track">
                  <span
                    style={{ width: `${d.totalPlants ? (s.value / d.totalPlants) * 100 : 0}%` }}
                    className={`progress-${s.name.toLowerCase()}`}
                  />
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
      <div className="two-columns">
        <Card
          title="Recent alerts"
          action={
            <Link className="text-link" to="/alerts">
              View all
            </Link>
          }
        >
          {d.recentAlerts.length ? (
            d.recentAlerts.map((a) => (
              <Link className="activity-row" to={`/plants/${a.plantId}?tab=alerts`} key={a.id}>
                <span className={`alert-icon severity-${a.severity.toLowerCase()}`}>
                  <Bell size={17} />
                </span>
                <div>
                  <strong>{a.title}</strong>
                  <small>
                    {a.plant.name} · {date(a.createdAt)}
                  </small>
                </div>
                <Badge value={a.severity} />
              </Link>
            ))
          ) : (
            <Empty title="No recent alerts" />
          )}
        </Card>
        <Card title="Recent maintenance">
          {d.recentMaintenance.length ? (
            d.recentMaintenance.map((m) => (
              <Link className="activity-row" to={`/plants/${m.plantId}?tab=maintenance`} key={m.id}>
                <span className="plant-icon">
                  <Wrench size={17} />
                </span>
                <div>
                  <strong>{m.title}</strong>
                  <small>
                    {label(m.type)} · {date(m.scheduledDate)}
                  </small>
                </div>
                <Badge value={m.status} />
              </Link>
            ))
          ) : (
            <Empty title="No maintenance activity" />
          )}
        </Card>
      </div>
      <p className="data-note">
        All figures are calculated from database records. Monitoring refreshes every 60 seconds.
      </p>
    </>
  );
}
