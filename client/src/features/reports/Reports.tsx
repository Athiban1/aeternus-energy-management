import { useState } from 'react';
import { Download, Sun, Boxes, Activity, Wrench } from 'lucide-react';
import { toast } from 'sonner';
import { Card, Filter, PageHeader } from '../../components/common';
import { Button } from '../../components/ui/button';
import { qs, useApi } from '../../services/api';
import type { Plant } from '../../types';
export function Reports() {
  const [plant, setPlant] = useState('');
  const [from, setFrom] = useState(new Date(Date.now() - 29 * 86400000).toISOString().slice(0, 10));
  const [to, setTo] = useState(new Date().toISOString().slice(0, 10));
  const [busy, setBusy] = useState('');
  const plants = useApi<Plant[]>('/plants?limit=100');
  async function download(type: string) {
    if (!from || !to || from > to) {
      toast.error('Choose a valid date range');
      return;
    }
    setBusy(type);
    try {
      const response = await fetch(`/api/v1/reports/${type}?${qs({ plantId: plant, from, to })}`, {
        credentials: 'include',
      });
      if (!response.ok) {
        const body = await response.json();
        throw Error(body.message);
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `aeternus-${type}-${to}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success('Report downloaded');
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy('');
    }
  }
  return (
    <>
      <PageHeader
        title="Reports & exports"
        description="Download your operational records for analysis and review."
      />
      <Card title="Report filters" subtitle="Select a plant and an inclusive UTC date range.">
        <div className="report-filters">
          <label className="field">
            <span>Solar plant</span>
            <Filter
              label="Report plant"
              value={plant}
              onChange={setPlant}
              placeholder="All solar plants"
              options={(plants.data?.data ?? []).map((p) => ({ value: p.id, label: p.name }))}
            />
          </label>
          <label className="field">
            <span>From date</span>
            <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
          </label>
          <label className="field">
            <span>To date</span>
            <input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
          </label>
        </div>
      </Card>
      <div className="report-grid">
        {[
          {
            type: 'plants',
            title: 'Plant inventory',
            description:
              'Plant codes, locations, installed capacity, and operational status. Current inventory snapshot; date range does not apply.',
            Icon: Sun,
          },
          {
            type: 'assets',
            title: 'Asset inventory',
            description:
              'Equipment, serial numbers, specifications, and status. Current inventory snapshot; date range does not apply.',
            Icon: Boxes,
          },
          {
            type: 'energy',
            title: 'Energy generation',
            description:
              'Power, consumption, irradiance, temperature, and sample intervals within the selected dates.',
            Icon: Activity,
          },
          {
            type: 'maintenance',
            title: 'Maintenance records',
            description:
              'Service history, technicians, scheduled dates, completion dates, and notes.',
            Icon: Wrench,
          },
        ].map(({ type, title, description, Icon }) => (
          <Card key={type} className="report-card">
            <span className="report-icon">
              <Icon size={25} />
            </span>
            <h2>{title}</h2>
            <p>{description}</p>
            <Button variant="outline" disabled={!!busy} onClick={() => void download(type)}>
              <Download size={16} />
              {busy === type ? 'Preparing…' : 'Download CSV'}
            </Button>
          </Card>
        ))}
      </div>
      <p className="data-note">
        CSV exports are generated from the database and protect against spreadsheet formula
        injection.
      </p>
    </>
  );
}
