import { useState } from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Plus, ShieldCheck, Sun, BookOpen } from 'lucide-react';
import { z } from 'zod';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Badge,
  Card,
  Empty,
  ErrorState,
  Filter,
  Loading,
  PageHeader,
} from '../../components/common';
import { RecordForm } from '../../components/common/RecordForm';
import { Button } from '../../components/ui/button';
import { useApi, useSave } from '../../services/api';
import { date, number } from '../../lib/utils';
import { useUser } from '../auth/Auth';
import type { Plant, User } from '../../types';
export function Sites() {
  const query = useApi<Plant[]>('/plants?limit=100');
  if (query.isPending) return <Loading />;
  if (query.error) return <ErrorState error={query.error} />;
  const groups = query.data.data.reduce<Record<string, Plant[]>>((result, p) => {
    (result[p.location] ??= []).push(p);
    return result;
  }, {});
  return (
    <>
      <PageHeader
        title="Sites & projects"
        description="Explore your solar facilities by location."
      />
      <div className="site-grid">
        {Object.entries(groups).map(([location, plants]) => (
          <Card key={location} className="site-card">
            <span className="report-icon">
              <MapPin size={24} />
            </span>
            <h2>{location}</h2>
            <p>
              {plants?.length} facilities · {number(plants?.reduce((s, p) => s + p.capacityMWp, 0))}{' '}
              MWp installed
            </p>
            <div>
              {plants?.map((p) => (
                <Link className="site-plant" key={p.id} to={`/plants/${p.id}`}>
                  <Sun size={17} />
                  <strong>{p.name}</strong>
                  <Badge value={p.status} />
                </Link>
              ))}
            </div>
          </Card>
        ))}
      </div>
      {!query.data.data.length && <Empty title="No sites registered" />}
    </>
  );
}
const userSchema = z.object({
  name: z.string().min(2),
  email: z.email(),
  password: z.string().min(12, 'Use at least 12 characters'),
  role: z.enum(['ADMIN', 'VIEWER']),
});
export function Users() {
  const query = useApi<User[]>('/users');
  const admin = useUser().role === 'ADMIN';
  const [adding, setAdding] = useState(false);
  const save = useSave('/users', 'POST', () => setAdding(false));
  return (
    <>
      <PageHeader
        title="Users & roles"
        description="Manage workspace access with clear administrator and viewer permissions."
        action={
          admin && (
            <Button onClick={() => setAdding(true)}>
              <Plus size={16} /> Add user
            </Button>
          )
        }
      />
      <div className="info-banner">
        <ShieldCheck size={19} />
        <span>
          Administrators manage records. Viewers have read-only access. The last administrator is
          protected from demotion.
        </span>
      </div>
      <Card title="Workspace members">
        {query.isPending ? (
          <Loading />
        ) : query.error ? (
          <ErrorState error={query.error} />
        ) : (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Joined</th>
                  {admin && <th>Manage role</th>}
                </tr>
              </thead>
              <tbody>
                {query.data.data.map((u) => (
                  <UserRow key={u.id} user={u} admin={admin} />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
      {adding && (
        <RecordForm
          title="Add workspace user"
          schema={userSchema}
          fields={[
            { name: 'name', label: 'Full name', required: true },
            { name: 'email', label: 'Email address', type: 'email', required: true },
            { name: 'password', label: 'Temporary password', type: 'password', required: true },
            {
              name: 'role',
              label: 'Role',
              options: [
                { value: 'VIEWER', label: 'Viewer' },
                { value: 'ADMIN', label: 'Administrator' },
              ],
            },
          ]}
          values={{ name: '', email: '', password: '', role: 'VIEWER' }}
          onSubmit={(v) => save.mutate(v)}
          onClose={() => setAdding(false)}
          pending={save.isPending}
        />
      )}
    </>
  );
}
function UserRow({ user, admin }: { user: User; admin: boolean }) {
  const save = useSave(`/users/${user.id}`, 'PATCH');
  return (
    <tr>
      <td>
        <strong>{user.name}</strong>
      </td>
      <td>{user.email}</td>
      <td>
        <Badge value={user.role} />
      </td>
      <td>{date(user.createdAt)}</td>
      {admin && (
        <td>
          <Filter
            label={`Role for ${user.name}`}
            value={user.role}
            onChange={(role) => {
              if (!save.isPending) save.mutate({ role });
            }}
            options={['ADMIN', 'VIEWER']}
          />
        </td>
      )}
    </tr>
  );
}
const profileSchema = z.object({ name: z.string().trim().min(2), compact: z.boolean() });
export function Settings() {
  const user = useUser();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<z.infer<typeof profileSchema>>({
    resolver: zodResolver(profileSchema),
    defaultValues: { name: user.name, compact: user.preferences?.compact ?? false },
  });
  const save = useSave('/profile', 'PATCH');
  return (
    <>
      <PageHeader
        title="Settings"
        description="Keep your profile current and choose how your workspace is displayed."
      />
      <Card
        title="Profile & display preferences"
        subtitle="Preferences are saved to your account."
        className="settings-card"
      >
        <form
          className="settings-form"
          onSubmit={handleSubmit(({ name, compact }) =>
            save.mutate({ name, preferences: { compact } }),
          )}
        >
          <label className="field">
            <span>Full name</span>
            <input {...register('name')} />
            <small className="field-error">{errors.name?.message}</small>
          </label>
          <label className="field">
            <span>Email address</span>
            <input readOnly value={user.email} />
            <small>Your administrator manages account access.</small>
          </label>
          <label className="checkbox-field">
            <input type="checkbox" {...register('compact')} />
            <div>
              <strong>Compact tables</strong>
              <small>Reduce table row spacing for dense operational views.</small>
            </div>
          </label>
          <Button disabled={save.isPending}>
            {save.isPending ? 'Saving…' : 'Save preferences'}
          </Button>
        </form>
      </Card>
    </>
  );
}
export function Help() {
  return (
    <>
      <PageHeader
        title="Support & help"
        description="A practical guide to your Aeternus Energy workspace."
      />
      <div className="two-columns">
        <Card title="Working with your portfolio">
          <div className="help-content">
            <BookOpen size={28} />
            <h3>From plant to equipment</h3>
            <p>
              Open Solar Plant List to search your facilities. Select a plant to view its overview,
              performance, assets, maintenance logs, and alerts. Each tab has a shareable URL.
            </p>
            <h3>Keeping records up to date</h3>
            <p>
              Administrators can add and edit plants and equipment, schedule service, and
              acknowledge alerts. Historical records protect plants and assets from accidental
              deletion.
            </p>
            <h3>Sharing reports</h3>
            <p>
              Use Reports to choose a plant and date range, then export a CSV file for your
              spreadsheet application.
            </p>
            <Button asChild variant="outline">
              <Link to="/plants">Explore solar plants</Link>
            </Button>
          </div>
        </Card>
        <Card title="Frequently asked questions">
          <div className="faq">
            {[
              [
                'Is this connected to physical equipment?',
                'No. All plants are demonstration records. Historical power, irradiance, temperature, and demand readings are simulated and stored in MySQL. No hardware controls are implemented.',
              ],
              [
                'What is the difference between MW and MWh?',
                'MW is power at a point in time. MWh is energy accumulated over a period. This application integrates each power sample using its recorded interval, clipped to the selected UTC date range.',
              ],
              [
                'Why is performance ratio N/A?',
                'A defensible performance ratio requires reference irradiation and a validated baseline. This demonstration does not invent these inputs.',
              ],
              [
                'Why can’t I edit a record?',
                'Viewer accounts can inspect and export records. Administrator accounts have editing permissions enforced by the backend.',
              ],
              [
                'When do dashboards refresh?',
                'Monitoring pages refresh every 60 seconds while open. Mutations refresh cached data immediately. Seeded readings are historical; refresh does not fabricate new samples.',
              ],
            ].map(([q, a]) => (
              <details key={q}>
                <summary>{q}</summary>
                <p>{a}</p>
              </details>
            ))}
          </div>
        </Card>
      </div>
      <Card className="version-card">
        <strong>Aeternus Energy Management</strong>
        <span>Version 1.0.0 · Demonstration workspace</span>
        <span>
          Technical setup and deployment instructions are included in the repository README.
        </span>
      </Card>
    </>
  );
}
