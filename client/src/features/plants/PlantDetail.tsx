import { useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { Pencil, LayoutDashboard, Activity, Boxes, Wrench, Bell, Zap, MapPin } from 'lucide-react';
import { MapContainer, TileLayer, CircleMarker, Popup } from 'react-leaflet';
import { Badge, Card, Empty, ErrorState, Loading, PageHeader } from '../../components/common';
import { Button } from '../../components/ui/button';
import { PowerChart } from '../../components/charts/Charts';
import { useApi, qs } from '../../services/api';
import { date, number, resolvePowerMW } from '../../lib/utils';
import { useUser } from '../auth/Auth';
import { PlantForm } from './PlantForm';
import { Assets } from '../assets/Assets';
import { Performance } from '../performance/Performance';
import { Maintenance } from '../maintenance/Maintenance';
import { Alerts } from '../alerts/Alerts';
import type { Plant, Asset, Performance as PerformanceData } from '../../types';
const tabs = [
  ['overview', 'Overview', LayoutDashboard],
  ['performance', 'Performance', Activity],
  ['assets', 'Assets', Boxes],
  ['maintenance', 'Maintenance logs', Wrench],
  ['alerts', 'Alerts', Bell],
] as const;
export function PlantDetail() {
  const { plantId = '' } = useParams();
  const [params, setParams] = useSearchParams();
  const requested = params.get('tab') ?? 'overview';
  const tab = tabs.some(([id]) => id === requested) ? requested : 'overview';
  const query = useApi<Plant>(`/plants/${plantId}`);
  const [editing, setEditing] = useState(false);
  const admin = useUser().role === 'ADMIN';
  if (query.isPending) return <Loading />;
  if (query.error) return <ErrorState error={query.error} />;
  const p = query.data.data;
  return (
    <>
      <PageHeader
        title={p.name}
        description={
          p.description || ''
        }
        back="/plants"
        action={
          admin && (
            <Button variant="outline" onClick={() => setEditing(true)}>
              <Pencil size={15} /> Edit plant
            </Button>
          )
        }
      />
      <div className="plant-context">
        <Badge value={p.status} />
        <span>{p.plantCode}</span>
        <span>
          <MapPin size={13} /> {p.location}
        </span>
        <span>Updated {date(p.updatedAt)}</span>
      </div>
      <nav className="tabs" aria-label="Plant sections">
        {tabs.map(([id, title, Icon]) => (
          <button
            key={id}
            className={tab === id ? 'active' : ''}
            aria-current={tab === id ? 'page' : undefined}
            onClick={() => setParams({ tab: id })}
          >
            <Icon size={17} />
            {title}
          </button>
        ))}
      </nav>
      {tab === 'overview' && <Overview plant={p} />}{' '}
      {tab === 'performance' && <Performance plantId={plantId} />}{' '}
      {tab === 'assets' && <Assets plantId={plantId} />}{' '}
      {tab === 'maintenance' && <Maintenance plantId={plantId} />}{' '}
      {tab === 'alerts' && <Alerts plantId={plantId} />}{' '}
      {editing && <PlantForm plant={p} onClose={() => setEditing(false)} />}
    </>
  );
}
function Overview({ plant: p }: { plant: Plant }) {
  const perf = useApi<PerformanceData>(
    `/performance?${qs({ plantId: p.id, days: 1 })}`,
    true,
    true,
  );
  const assets = useApi<Asset[]>(`/assets?${qs({ plantId: p.id, limit: 100 })}`);
  const currentPowerMW = resolvePowerMW(p.capacityMWp, p.status, p.currentPowerMW);
  return (
    <>
      <div className="overview-grid">
        <Card title="Plant information" className="plant-information">
          <dl className="key-values">
            <div>
              <dt>Plant code</dt>
              <dd>{p.plantCode}</dd>
            </div>
            <div>
              <dt>Database ID</dt>
              <dd className="record-id">{p.id}</dd>
            </div>
            <div>
              <dt>Operational status</dt>
              <dd>
                <Badge value={p.status} />
              </dd>
            </div>
            <div>
              <dt>Installed capacity</dt>
              <dd>{number(p.capacityMWp)} MWp</dd>
            </div>
            <div>
              <dt>Commissioned on</dt>
              <dd>{date(p.commissionedDate)}</dd>
            </div>
            <div>
              <dt>Energy today</dt>
              <dd>{number(p.todayEnergyMWh)} MWh</dd>
            </div>
          </dl>
        </Card>
        <Card title="Current power output" className="plant-output">
          <div className="power-display">
            <span>
              <Zap size={36} />
            </span>
            <strong>
              {number(currentPowerMW)} <small>MW</small>
            </strong>
            <p>Latest simulated power reading</p>
            <div className="power-caption">
              {`${number(p.capacityMWp ? (currentPowerMW / p.capacityMWp) * 100 : 0)}% of installed capacity`}
            </div>
          </div>
        </Card>
        <Card title="Plant location" className="plant-location">
          {p.latitude != null && p.longitude != null ? (
            <>
              <MapContainer
                key={p.id}
                center={[Number(p.latitude), Number(p.longitude)]}
                zoom={9}
                scrollWheelZoom={false}
                className="plant-map"
              >
                <TileLayer
                  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                  referrerPolicy="strict-origin-when-cross-origin"
                />
                <CircleMarker
                  center={[Number(p.latitude), Number(p.longitude)]}
                  radius={9}
                  pathOptions={{ color: '#7771ce', fillColor: '#7771ce', fillOpacity: 0.8 }}
                >
                  <Popup>{p.name}</Popup>
                </CircleMarker>
              </MapContainer>
              <p className="map-caption">
                <MapPin size={15} />
                {p.location}{' '}
                <small>
                  {number(p.latitude, 3)}, {number(p.longitude, 3)}
                </small>
              </p>
            </>
          ) : (
            <Empty
              title="Location unavailable"
              description="Add plant coordinates to display its location."
            />
          )}
        </Card>
      </div>
      <div className="two-columns">
        <Card title="Today's generation trend" subtitle="Power output · MW · UTC">
          {perf.isPending ? (
            <Loading />
          ) : perf.error ? (
            <ErrorState error={perf.error} />
          ) : (
            <PowerChart data={perf.data.data.power} />
          )}
        </Card>
        <Card title="Asset health" subtitle="Equipment in the current response (up to 100 assets)">
          {assets.isPending ? (
            <Loading />
          ) : assets.error ? (
            <ErrorState error={assets.error} />
          ) : assets.data.data.length ? (
            <div className="status-distribution">
              {['OPERATIONAL', 'UNDER_MAINTENANCE', 'FAULTY', 'OFFLINE'].map((status) => (
                <div key={status}>
                  <div>
                    <Badge value={status} />
                    <strong>{assets.data.data.filter((a) => a.status === status).length}</strong>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <Empty title="No assets registered" />
          )}
        </Card>
      </div>
    </>
  );
}
