import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Plus,
  LayoutGrid,
  List,
  MapPin,
  CalendarDays,
  Activity,
  Hash,
  Pencil,
  Trash2,
} from 'lucide-react';
import { z } from 'zod';
import {
  Badge,
  Card,
  Confirm,
  Empty,
  ErrorState,
  Filter,
  Loading,
  Modal,
  PageHeader,
  Pager,
  SearchInput,
} from '../../components/common';
import { RecordForm, type FormField } from '../../components/common/RecordForm';
import { Button } from '../../components/ui/button';
import { useApi, useSave, qs } from '../../services/api';
import { assetStatuses, assetTypes, date, dateInput, label } from '../../lib/utils';
import { useUser } from '../auth/Auth';
import type { Asset, Plant } from '../../types';
const schema = z.object({
  plantId: z.string().min(1, 'Select a plant'),
  name: z.string().trim().min(2),
  serialNumber: z.string().trim().min(2),
  type: z.string().min(1),
  status: z.string().min(1),
  location: z.string().min(1),
  installationDate: z.string().min(1),
  manufacturer: z.string(),
  model: z.string(),
  specifications: z.string(),
  lastActivity: z
    .string()
    .refine((v) => !v || !Number.isNaN(Date.parse(v + 'Z')), 'Enter a valid UTC date and time')
    .transform((v) => (v ? new Date(v + 'Z').toISOString() : null)),
});
function AssetForm({
  asset,
  plantId,
  onClose,
}: {
  asset?: Asset;
  plantId?: string;
  onClose: () => void;
}) {
  const plants = useApi<Plant[]>('/plants?limit=100');
  const save = useSave(
    asset ? `/assets/${asset.id}` : '/assets',
    asset ? 'PATCH' : 'POST',
    onClose,
  );
  const fields: FormField[] = [
    { name: 'name', label: 'Asset name', required: true },
    { name: 'serialNumber', label: 'Serial number', required: true },
    {
      name: 'plantId',
      label: 'Solar plant',
      required: true,
      options: [
        { value: '', label: 'Select a plant' },
        ...(plants.data?.data ?? []).map((p) => ({ value: p.id, label: p.name })),
      ],
    },
    {
      name: 'type',
      label: 'Equipment type',
      options: assetTypes.map((value) => ({ value, label: label(value) })),
    },
    {
      name: 'status',
      label: 'Status',
      options: assetStatuses.map((value) => ({ value, label: label(value) })),
    },
    { name: 'location', label: 'Location within plant', required: true },
    { name: 'installationDate', label: 'Installation date', type: 'date', required: true },
    { name: 'manufacturer', label: 'Manufacturer' },
    { name: 'model', label: 'Model' },
    { name: 'lastActivity', label: 'Last activity (UTC)', type: 'datetime-local' },
    { name: 'specifications', label: 'Equipment specifications', type: 'textarea', wide: true },
  ];
  return (
    <RecordForm
      title={asset ? 'Edit asset' : 'Add asset'}
      schema={schema}
      fields={fields}
      values={{
        plantId: asset?.plantId ?? plantId ?? '',
        name: asset?.name ?? '',
        serialNumber: asset?.serialNumber ?? '',
        type: asset?.type ?? 'SOLAR_PANEL',
        status: asset?.status ?? 'OPERATIONAL',
        location: asset?.location ?? '',
        installationDate: dateInput(asset?.installationDate),
        manufacturer: asset?.manufacturer ?? '',
        model: asset?.model ?? '',
        lastActivity: asset?.lastActivity?.slice(0, 16) ?? new Date().toISOString().slice(0, 16),
        specifications: asset?.specifications ?? '',
      }}
      onSubmit={(v) => save.mutate(v)}
      onClose={onClose}
      pending={save.isPending}
    />
  );
}
function AssetDetails({
  id,
  onClose,
  onEdit,
}: {
  id: string;
  onClose: () => void;
  onEdit: (asset: Asset) => void;
}) {
  const query = useApi<Asset>(`/assets/${id}`);
  const admin = useUser().role === 'ADMIN';
  return (
    <Modal title="Equipment details" open onClose={onClose}>
      {query.isPending ? (
        <Loading />
      ) : query.error ? (
        <ErrorState error={query.error} />
      ) : (
        <div className="asset-detail">
          <img
            className="equipment-image"
            src={`/equipment/${query.data.data.type.toLowerCase()}.svg`}
            alt={label(query.data.data.type)}
          />
          <div className="detail-title">
            <h2>{query.data.data.name}</h2>
            <Badge value={query.data.data.status} />
          </div>
          <dl className="key-values">
            {[
              ['Serial number', query.data.data.serialNumber],
              ['Plant', query.data.data.plant.name],
              ['Location', query.data.data.location],
              ['Installed', date(query.data.data.installationDate)],
              ['Manufacturer', query.data.data.manufacturer || 'Not recorded'],
              ['Model', query.data.data.model || 'Not recorded'],
              ['Last activity', date(query.data.data.lastActivity)],
            ].map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
          <h3>Specifications</h3>
          <p className="pre-wrap">
            {query.data.data.specifications || 'No specifications recorded.'}
          </p>
          <h3>Maintenance history</h3>
          {query.data.data.maintenanceRecords?.length ? (
            query.data.data.maintenanceRecords.map((m) => (
              <div className="activity-row" key={m.id}>
                <div>
                  <strong>{m.title}</strong>
                  <small>
                    {date(m.scheduledDate)} · {m.technician}
                  </small>
                </div>
                <Badge value={m.status} />
              </div>
            ))
          ) : (
            <p className="muted">No maintenance records for this asset.</p>
          )}
          {admin && (
            <div className="form-footer">
              <Button onClick={() => onEdit(query.data.data)}>
                <Pencil size={16} /> Edit asset
              </Button>
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}
export function Assets({ plantId }: { plantId?: string }) {
  const admin = useUser().role === 'ADMIN';
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [type, setType] = useState('');
  const [plant, setPlant] = useState('');
  const [page, setPage] = useState(1);
  const [grid, setGrid] = useState(true);
  const [editing, setEditing] = useState<Asset | true | null>(null);
  const [details, setDetails] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<Asset | null>(null);
  const plants = useApi<Plant[]>('/plants?limit=100', !plantId);
  const query = useApi<Asset[]>(
    `/assets?${qs({ q, status, type, plantId: plantId ?? plant, page, limit: grid ? 6 : 10 })}`,
  );
  const remove = useSave(`/assets/${deleting?.id}`, 'DELETE', () => setDeleting(null));
  const reset = (fn: (v: string) => void) => (v: string) => {
    fn(v);
    setPage(1);
  };
  return (
    <>
      {!plantId && (
        <PageHeader
          title="Asset management"
          description="A complete inventory of the equipment powering your portfolio."
        />
      )}
      <div className="toolbar asset-toolbar">
        <SearchInput
          value={q}
          onChange={reset(setQ)}
          placeholder="Search assets by name or serial number…"
        />
        {!plantId && (
          <Filter
            label="Filter by plant"
            value={plant}
            onChange={reset(setPlant)}
            placeholder="All plants"
            options={(plants.data?.data ?? []).map((p) => ({ value: p.id, label: p.name }))}
          />
        )}
        <Filter
          label="Asset status"
          value={status}
          onChange={reset(setStatus)}
          placeholder="All statuses"
          options={assetStatuses}
        />
        <Filter
          label="Asset type"
          value={type}
          onChange={reset(setType)}
          placeholder="All types"
          options={assetTypes}
        />
        <div className="view-toggle">
          <Button
            aria-label="Grid view"
            variant={grid ? 'default' : 'ghost'}
            size="icon"
            onClick={() => {
              setGrid(true);
              setPage(1);
            }}
          >
            <LayoutGrid size={16} />
          </Button>
          <Button
            aria-label="Table view"
            variant={!grid ? 'default' : 'ghost'}
            size="icon"
            onClick={() => {
              setGrid(false);
              setPage(1);
            }}
          >
            <List size={16} />
          </Button>
        </div>
        {admin && (
          <Button onClick={() => setEditing(true)}>
            <Plus size={16} /> Add asset
          </Button>
        )}
      </div>
      {query.isPending ? (
        <Loading />
      ) : query.error ? (
        <ErrorState error={query.error} />
      ) : !query.data.data.length ? (
        <Card>
          <Empty />
        </Card>
      ) : grid ? (
        <div className="asset-grid">
          {query.data.data.map((a) => (
            <article className="asset-card" key={a.id}>
              <img
                className="equipment-image"
                src={`/equipment/${a.type.toLowerCase()}.svg`}
                alt={`${label(a.type)} illustration`}
              />
              <div className="asset-title">
                <h2>{a.name}</h2>
                {admin && (
                  <div className="row-actions">
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Edit ${a.name}`}
                      onClick={() => setEditing(a)}
                    >
                      <Pencil size={14} />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Delete ${a.name}`}
                      onClick={() => setDeleting(a)}
                    >
                      <Trash2 size={14} />
                    </Button>
                  </div>
                )}
              </div>
              <p className="muted">
                {label(a.type)}
                {!plantId && (
                  <>
                    {' '}
                    · <Link to={`/plants/${a.plantId}`}>{a.plant.name}</Link>
                  </>
                )}
              </p>
              <Badge value={a.status} />
              <dl className="asset-metadata">
                <div>
                  <Hash />
                  <dt>Serial no.</dt>
                  <dd>{a.serialNumber}</dd>
                </div>
                <div>
                  <MapPin />
                  <dt>Location</dt>
                  <dd>{a.location}</dd>
                </div>
                <div>
                  <CalendarDays />
                  <dt>Installed</dt>
                  <dd>{date(a.installationDate)}</dd>
                </div>
                <div>
                  <Activity />
                  <dt>Last activity</dt>
                  <dd>{date(a.lastActivity)}</dd>
                </div>
              </dl>
              <Button className="full-width" variant="outline" onClick={() => setDetails(a.id)}>
                View details
              </Button>
            </article>
          ))}
        </div>
      ) : (
        <Card>
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Asset</th>
                  <th>Plant</th>
                  <th>Type</th>
                  <th>Status</th>
                  <th>Serial number</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {query.data.data.map((a) => (
                  <tr key={a.id}>
                    <td>
                      <button className="text-link" onClick={() => setDetails(a.id)}>
                        {a.name}
                      </button>
                    </td>
                    <td>{a.plant.name}</td>
                    <td>{label(a.type)}</td>
                    <td>
                      <Badge value={a.status} />
                    </td>
                    <td>{a.serialNumber}</td>
                    <td>
                      <div className="row-actions">
                        <Button size="sm" variant="outline" onClick={() => setDetails(a.id)}>
                          Details
                        </Button>
                        {admin && (
                          <>
                            <Button
                              variant="ghost"
                              size="icon"
                              aria-label={`Edit ${a.name}`}
                              onClick={() => setEditing(a)}
                            >
                              <Pencil size={15} />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              aria-label={`Delete ${a.name}`}
                              onClick={() => setDeleting(a)}
                            >
                              <Trash2 size={15} />
                            </Button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
      <Pager pagination={query.data?.pagination} onPage={setPage} />
      {editing && (
        <AssetForm
          asset={editing === true ? undefined : editing}
          plantId={plantId}
          onClose={() => setEditing(null)}
        />
      )}{' '}
      {details && (
        <AssetDetails
          id={details}
          onClose={() => setDetails(null)}
          onEdit={(a) => {
            setDetails(null);
            setEditing(a);
          }}
        />
      )}
      {deleting && (
        <Confirm
          title={`Delete ${deleting.name}?`}
          description="Deletion is permanent. Assets with historical maintenance or alerts are protected."
          pending={remove.isPending}
          onClose={() => setDeleting(null)}
          onConfirm={() => remove.mutate({})}
        />
      )}
    </>
  );
}
