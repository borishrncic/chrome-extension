import { FormEvent, useEffect, useState } from 'react';
import type { Category, PostStatus, StoredConfig } from '../types';
import { request } from '../utils/runtime';

type FormState = {
  wpUrl: string;
  authType: StoredConfig['authType'];
  user: string;
  password: string;
  token: string;
  defaultStatus: PostStatus;
  defaultCategoryId: number | '';
};

const initialForm: FormState = {
  wpUrl: '',
  authType: 'applicationPassword',
  user: '',
  password: '',
  token: '',
  defaultStatus: 'draft',
  defaultCategoryId: '',
};

function App() {
  const [form, setForm] = useState<FormState>(initialForm);
  const [categories, setCategories] = useState<Category[]>([]);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    const hydrate = async () => {
      try {
        const cfg = await request({ type: 'GET_CONFIG' });
        if (cfg) {
          setForm({
            wpUrl: cfg.wpUrl,
            authType: cfg.authType,
            user: cfg.authCredentials.user ?? '',
            password: cfg.authCredentials.password ?? '',
            token: cfg.authCredentials.token ?? '',
            defaultStatus: cfg.defaultStatus,
            defaultCategoryId: cfg.defaultCategoryId ?? '',
          });
        }
        const existingCategories = await request({ type: 'GET_CATEGORIES' });
        setCategories(existingCategories);
      } catch (err) {
        setMessage({ type: 'error', text: err instanceof Error ? err.message : String(err) });
      }
    };
    hydrate();
  }, []);

  const handleFieldChange = (field: keyof FormState, value: string | number | '') => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    try {
      const payload: Partial<StoredConfig> = {
        wpUrl: form.wpUrl.trim(),
        authType: form.authType,
        defaultStatus: form.defaultStatus,
        defaultCategoryId: form.defaultCategoryId === '' ? null : Number(form.defaultCategoryId),
        authCredentials:
          form.authType === 'applicationPassword'
            ? { user: form.user.trim(), password: form.password.trim() }
            : { token: form.token.trim() },
      };
      await request({ type: 'SAVE_CONFIG', payload });
      setMessage({ type: 'success', text: 'Settings saved.' });
    } catch (err) {
      setMessage({ type: 'error', text: err instanceof Error ? err.message : String(err) });
    }
  };

  const handleTestConnection = async () => {
    try {
      await request({ type: 'TEST_CONNECTION' });
      setMessage({ type: 'success', text: 'Connection successful.' });
    } catch (err) {
      setMessage({ type: 'error', text: err instanceof Error ? err.message : String(err) });
    }
  };

  const handleRefreshCategories = async () => {
    try {
      const refreshed = await request({ type: 'REFRESH_CATEGORIES' });
      setCategories(refreshed);
      setMessage({ type: 'success', text: 'Categories refreshed.' });
    } catch (err) {
      setMessage({ type: 'error', text: err instanceof Error ? err.message : String(err) });
    }
  };

  return (
    <div className="options">
      <h1>WP DropShot Settings</h1>
      <form onSubmit={handleSubmit}>
        <div className="field">
          <label htmlFor="wpUrl">WordPress URL</label>
          <input
            id="wpUrl"
            value={form.wpUrl}
            onChange={(event) => handleFieldChange('wpUrl', event.target.value)}
            placeholder="https://boris.hr"
            required
          />
        </div>

        <div className="field">
          <label>Authentication</label>
          <div className="radio-row">
            <label>
              <input
                type="radio"
                name="authType"
                value="applicationPassword"
                checked={form.authType === 'applicationPassword'}
                onChange={() => handleFieldChange('authType', 'applicationPassword')}
              />
              Application Password
            </label>
            <label>
              <input
                type="radio"
                name="authType"
                value="token"
                checked={form.authType === 'token'}
                onChange={() => handleFieldChange('authType', 'token')}
              />
              Token
            </label>
          </div>
        </div>

        {form.authType === 'applicationPassword' ? (
          <>
            <div className="field">
              <label htmlFor="user">Username</label>
              <input
                id="user"
                value={form.user}
                onChange={(event) => handleFieldChange('user', event.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="password">Application Password</label>
              <input
                id="password"
                type="password"
                value={form.password}
                onChange={(event) => handleFieldChange('password', event.target.value)}
              />
            </div>
          </>
        ) : (
          <div className="field">
            <label htmlFor="token">Token</label>
            <input
              id="token"
              value={form.token}
              onChange={(event) => handleFieldChange('token', event.target.value)}
            />
          </div>
        )}

        <div className="field">
          <label>Default Status</label>
          <div className="radio-row">
            <label>
              <input
                type="radio"
                name="defaultStatus"
                value="draft"
                checked={form.defaultStatus === 'draft'}
                onChange={() => handleFieldChange('defaultStatus', 'draft')}
              />
              Draft
            </label>
            <label>
              <input
                type="radio"
                name="defaultStatus"
                value="publish"
                checked={form.defaultStatus === 'publish'}
                onChange={() => handleFieldChange('defaultStatus', 'publish')}
              />
              Publish
            </label>
          </div>
        </div>

        <div className="field">
          <label htmlFor="defaultCategory">Default Category</label>
          <select
            id="defaultCategory"
            value={form.defaultCategoryId}
            onChange={(event) => handleFieldChange('defaultCategoryId', event.target.value ? Number(event.target.value) : '')}
          >
            <option value="">None</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </div>

        <div className="button-row">
          <button type="submit" className="primary-button">
            Save Settings
          </button>
          <button type="button" className="secondary-button" onClick={handleTestConnection}>
            Test Connection
          </button>
          <button type="button" className="secondary-button" onClick={handleRefreshCategories}>
            Refresh Categories
          </button>
        </div>
      </form>

      {message && <div className={`message ${message.type}`}>{message.text}</div>}
    </div>
  );
}

export default App;

