import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Eye, Pencil, Trash2, Sun, MapPin, ArrowDownUp } from 'lucide-react';
import { useApi, useSave, qs } from '../../services/api';
import {
  Badge,
  Card,
  Confirm,
  Empty,
  ErrorState,
  Filter,
  Loading,
  PageHeader,
  Pager,
  SearchInput,
} from '../../components/common';
import { Button } from '../../components/ui/button';
import { date, number, plantStatuses } from '../../lib/utils';
import { useUser } from '../auth/Auth';
import { PlantForm } from './PlantForm';
import type { Plant } from '../../types';
export function Plants() {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [order, setOrder] = useState('asc');
  const [editing, setEditing] = useState<Plant | true | null>(null);
  const [deleting, setDeleting] = useState<Plant | null>(null);
  const admin = useUser().role === 'ADMIN';
  const query = useApi<Plant[]>(
    `/plants?${qs({ q: search, status, page, limit: 10, sort: 'name', order })}`,
  );
  const remove = useSave(`/plants/${deleting?.id}`, 'DELETE', () => setDeleting(null));
  return (
    <>
      <PageHeader
        title="Solar plant list"
        description="Manage and monitor every facility in your solar portfolio."
        action={
          admin && (
            <Button onClick={() => setEditing(true)}>
              <Plus size={17} /> Add new plant
            </Button>
          )
        }
      />
      <div className="toolbar">
        <SearchInput
          value={search}
          onChange={(v) => {
            setSearch(v);
            setPage(1);
          }}
          placeholder="Search by plant name or location…"
        />
        <Filter
          label="Plant status"
          value={status}
          onChange={(v) => {
            setStatus(v);
            setPage(1);
          }}
          placeholder="All statuses"
          options={plantStatuses}
        />
      </div>
      <Card
        title="Solar plants overview"
        subtitle="Your registered solar energy facilities"
        action={<span className="count-pill">{query.data?.pagination?.total ?? '—'} plants</span>}
      >
        {query.isPending ? (
          <Loading />
        ) : query.error ? (
          <ErrorState error={query.error} retry={() => void query.refetch()} />
        ) : !query.data.data.length ? (
          <Empty />
        ) : (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>
                    <button
                      className="sort-button"
                      onClick={() => setOrder(order === 'asc' ? 'desc' : 'asc')}
                    >
                      Plant name <ArrowDownUp size={13} />
                    </button>
                  </th>
                  <th>Location</th>
                  <th>Capacity</th>
                  <th>Current power</th>
                  <th>Status</th>
                  <th>Last updated</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {query.data.data.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <Link className="table-name" to={`/plants/${p.id}`}>
                        <span className="plant-icon">
                          <Sun size={19} />
                        </span>
                        <span>
                          {p.name}
                          <small>{p.plantCode}</small>
                        </span>
                      </Link>
                    </td>
                    <td>
                      <span className="inline-muted">
                        <MapPin size={13} />
                        {p.location}
                      </span>
                    </td>
                    <td>
                      <strong>{number(p.capacityMWp)}</strong> <span className="muted">MWp</span>
                    </td>
                    <td>
                      {number(p.currentPowerMW)} <span className="muted">MW</span>
                    </td>
                    <td>
                      <Badge value={p.status} />
                    </td>
                    <td className="muted">{date(p.updatedAt)}</td>
                    <td>
                      <div className="row-actions">
                        <Button asChild variant="ghost" size="icon">
                          <Link to={`/plants/${p.id}`} aria-label={`View ${p.name}`}>
                            <Eye size={16} />
                          </Link>
                        </Button>
                        {admin && (
                          <>
                            <Button
                              variant="ghost"
                              size="icon"
                              aria-label={`Edit ${p.name}`}
                              onClick={() => setEditing(p)}
                            >
                              <Pencil size={15} />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              aria-label={`Delete ${p.name}`}
                              onClick={() => setDeleting(p)}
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
        )}
        <Pager pagination={query.data?.pagination} onPage={setPage} />
      </Card>
      <p className="data-note">
        Power output represents the latest simulated reading. All timestamps are UTC.
      </p>
      {editing && (
        <PlantForm
          plant={editing === true ? undefined : editing}
          onClose={() => setEditing(null)}
        />
      )}{' '}
      {deleting && (
        <Confirm
          title={`Delete ${deleting.name}?`}
          description="This cannot be undone. Plants with assets or historical records cannot be deleted."
          onClose={() => setDeleting(null)}
          onConfirm={() => remove.mutate({})}
          pending={remove.isPending}
        />
      )}
    </>
  );
}
