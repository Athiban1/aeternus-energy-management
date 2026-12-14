import { useState } from 'react';
import { Plus, Pencil, Check } from 'lucide-react';
import { z } from 'zod';
import { Badge, Card, Empty, ErrorState, Filter, Loading, Pager } from '../../components/common';
import { RecordForm, type FormField } from '../../components/common/RecordForm';
import { Button } from '../../components/ui/button';
import { useApi, useSave, qs } from '../../services/api';
import { date, dateInput, label } from '../../lib/utils';
import { useUser } from '../auth/Auth';
import type { Maintenance as Record, Asset } from '../../types';
const statuses = ['SCHEDULED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'];
const types = ['PREVENTIVE', 'CORRECTIVE', 'INSPECTION'];
const schema = z.object({
  title: z.string().min(2),
  assetId: z.string().transform((v) => v || null),
  type: z.string().min(1),
  status: z.string().min(1),
  technician: z.string().min(2),
  scheduledDate: z.string().min(1),
  notes: z.string(),
});
function MaintenanceForm({
  record,
  plantId,
  onClose,
}: {
  record?: Record;
  plantId: string;
  onClose: () => void;
}) {
  const assets = useApi<Asset[]>(`/assets?${qs({ plantId, limit: 100 })}`);
  const save = useSave(
    record ? `/maintenance/${record.id}` : '/maintenance',
    record ? 'PATCH' : 'POST',
    onClose,
  );
  const fields: FormField[] = [
    { name: 'title', label: 'Maintenance title', required: true },
    {
      name: 'assetId',
      label: 'Associated asset',
      options: [
        { value: '', label: 'Plant-wide maintenance' },
        ...(assets.data?.data ?? []).map((a) => ({ value: a.id, label: a.name })),
      ],
    },
    {
      name: 'type',
      label: 'Maintenance type',
      options: types.map((value) => ({ value, label: label(value) })),
    },
    {
      name: 'status',
      label: 'Status',
      options: statuses.map((value) => ({ value, label: label(value) })),
    },
    { name: 'technician', label: 'Assigned technician', required: true },
    { name: 'scheduledDate', label: 'Scheduled date', type: 'date', required: true },
    { name: 'notes', label: 'Notes', type: 'textarea', wide: true },
  ];
  return (
    <RecordForm
      title={record ? 'Edit maintenance' : 'Schedule maintenance'}
      fields={fields}
      schema={schema}
      values={{
        title: record?.title ?? '',
        assetId: record?.assetId ?? '',
        type: record?.type ?? 'PREVENTIVE',
        status: record?.status ?? 'SCHEDULED',
        technician: record?.technician ?? '',
        scheduledDate: dateInput(record?.scheduledDate),
        notes: record?.notes ?? '',
      }}
      onSubmit={(v) => save.mutate({ ...v, plantId })}
      onClose={onClose}
      pending={save.isPending}
    />
  );
}
export function Maintenance({ plantId }: { plantId: string }) {
  const [status, setStatus] = useState('');
  const [type, setType] = useState('');
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<Record | true | null>(null);
  const admin = useUser().role === 'ADMIN';
  const query = useApi<Record[]>(`/maintenance?${qs({ plantId, status, type, page, limit: 10 })}`);
  return (
    <>
      <div className="toolbar">
        <Filter
          label="Maintenance status"
          value={status}
          onChange={(v) => {
            setStatus(v);
            setPage(1);
          }}
          placeholder="All statuses"
          options={statuses}
        />
        <Filter
          label="Maintenance type"
          value={type}
          onChange={(v) => {
            setType(v);
            setPage(1);
          }}
          placeholder="All maintenance types"
          options={types}
        />
        <span className="toolbar-spacer" />
        {admin && (
          <Button onClick={() => setEditing(true)}>
            <Plus size={16} /> Schedule maintenance
          </Button>
        )}
      </div>
      <Card title="Maintenance logs" subtitle="Planned work and service history for this facility">
        {query.isPending ? (
          <Loading />
        ) : query.error ? (
          <ErrorState error={query.error} />
        ) : !query.data.data.length ? (
          <Empty title="No maintenance records" />
        ) : (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Maintenance / asset</th>
                  <th>Type</th>
                  <th>Technician</th>
                  <th>Scheduled</th>
                  <th>Completed</th>
                  <th>Status</th>
                  {admin && <th>Actions</th>}
                </tr>
              </thead>
              <tbody>
                {query.data.data.map((m) => (
                  <MaintenanceRow
                    key={m.id}
                    record={m}
                    admin={admin}
                    onEdit={() => setEditing(m)}
                  />
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pager pagination={query.data?.pagination} onPage={setPage} />
      </Card>
      {editing && (
        <MaintenanceForm
          record={editing === true ? undefined : editing}
          plantId={plantId}
          onClose={() => setEditing(null)}
        />
      )}
    </>
  );
}
function MaintenanceRow({
  record: m,
  admin,
  onEdit,
}: {
  record: Record;
  admin: boolean;
  onEdit: () => void;
}) {
  const save = useSave(`/maintenance/${m.id}`, 'PATCH');
  return (
    <tr>
      <td>
        <strong>{m.title}</strong>
        <small className="cell-sub">{m.asset?.name ?? 'Plant-wide'}</small>
        {m.notes && <small className="cell-sub">{m.notes}</small>}
      </td>
      <td>{label(m.type)}</td>
      <td>{m.technician}</td>
      <td>{date(m.scheduledDate)}</td>
      <td>{date(m.completedDate)}</td>
      <td>
        <Badge value={m.status} />
      </td>
      {admin && (
        <td>
          <div className="row-actions">
            <Button variant="ghost" size="icon" aria-label={`Edit ${m.title}`} onClick={onEdit}>
              <Pencil size={15} />
            </Button>
            {!['COMPLETED', 'CANCELLED'].includes(m.status) && (
              <Button
                size="sm"
                variant="outline"
                disabled={save.isPending}
                onClick={() => save.mutate({ status: 'COMPLETED' })}
              >
                <Check size={14} /> Complete
              </Button>
            )}
          </div>
        </td>
      )}
    </tr>
  );
}
