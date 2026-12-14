import { useState } from 'react';
import { Bell, Check, CheckCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  Badge,
  Card,
  Empty,
  ErrorState,
  Filter,
  Loading,
  PageHeader,
  Pager,
} from '../../components/common';
import { Button } from '../../components/ui/button';
import { useApi, useSave, qs } from '../../services/api';
import { date, time } from '../../lib/utils';
import { useUser } from '../auth/Auth';
import type { Alert } from '../../types';
function AlertRow({ alert: a }: { alert: Alert }) {
  const admin = useUser().role === 'ADMIN';
  const save = useSave(`/alerts/${a.id}`, 'PATCH');
  return (
    <article className="alert-row">
      <span className={`alert-icon severity-${a.severity.toLowerCase()}`}>
        <Bell size={19} />
      </span>
      <div className="alert-content">
        <div className="alert-title">
          <h3>{a.title}</h3>
          <Badge value={a.severity} />
          <Badge value={a.status} />
        </div>
        <p>{a.description}</p>
        <small>
          <Link to={`/plants/${a.plantId}?tab=alerts`}>{a.plant.name}</Link>
          {a.asset && ` · ${a.asset.name}`} · {date(a.createdAt)} {time(a.createdAt)} UTC
        </small>
      </div>
      {admin && a.status !== 'RESOLVED' && (
        <div className="row-actions">
          {a.status === 'OPEN' && (
            <Button
              variant="outline"
              size="sm"
              disabled={save.isPending}
              onClick={() => save.mutate({ status: 'ACKNOWLEDGED' })}
            >
              <Check size={14} /> Acknowledge
            </Button>
          )}
          <Button
            variant="outline"
            size="sm"
            disabled={save.isPending}
            onClick={() => save.mutate({ status: 'RESOLVED' })}
          >
            <CheckCheck size={14} /> Resolve
          </Button>
        </div>
      )}
    </article>
  );
}
export function Alerts({ plantId }: { plantId?: string }) {
  const [severity, setSeverity] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const query = useApi<Alert[]>(
    `/alerts?${qs({ plantId, severity, status, page, limit: 10 })}`,
    true,
    true,
  );
  return (
    <>
      {!plantId && (
        <PageHeader
          title="Alerts & notifications"
          description="Track equipment issues and keep your operations team informed."
        />
      )}
      <div className="toolbar">
        <Filter
          label="Severity"
          value={severity}
          onChange={(v) => {
            setSeverity(v);
            setPage(1);
          }}
          placeholder="All severities"
          options={['INFO', 'WARNING', 'CRITICAL']}
        />
        <Filter
          label="Alert status"
          value={status}
          onChange={(v) => {
            setStatus(v);
            setPage(1);
          }}
          placeholder="All statuses"
          options={['OPEN', 'ACKNOWLEDGED', 'RESOLVED']}
        />
      </div>
      <Card
        title="Activity inbox"
        subtitle="Acknowledge issues and resolve them once corrective work is complete."
      >
        {query.isPending ? (
          <Loading />
        ) : query.error ? (
          <ErrorState error={query.error} />
        ) : !query.data.data.length ? (
          <Empty title="No alerts match these filters" />
        ) : (
          query.data.data.map((a) => <AlertRow key={a.id} alert={a} />)
        )}
        <Pager pagination={query.data?.pagination} onPage={setPage} />
      </Card>
    </>
  );
}
