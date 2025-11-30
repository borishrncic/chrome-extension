import { useEffect, useMemo, useState } from 'react';
import type { Category, MediaCandidate, PostStatus, StoredConfig } from '../types';
import { request } from '../utils/runtime';

type FormState = {
  title: string;
  credit: string;
  status: PostStatus;
  categoryIds: number[];
  selectedMediaIndex: number;
};

const getActiveTabUrl = () =>
  new Promise<string | null>((resolve) => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      resolve(tabs[0]?.url ?? null);
    });
  });

const initialForm: FormState = {
  title: '',
  credit: '',
  status: 'draft',
  categoryIds: [],
  selectedMediaIndex: 0,
};

function App() {
  const [config, setConfig] = useState<StoredConfig | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [form, setForm] = useState<FormState>(initialForm);
  const [media, setMedia] = useState<MediaCandidate[]>([]);
  const [sourceUrl, setSourceUrl] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successLink, setSuccessLink] = useState<string | null>(null);

  useEffect(() => {
    const loadInitialData = async () => {
      try {
        const cfg = await request({ type: 'GET_CONFIG' });
        if (cfg) {
          setConfig(cfg);
          setForm((prev) => ({
            ...prev,
            status: cfg.defaultStatus,
            categoryIds: cfg.defaultCategoryId ? [cfg.defaultCategoryId] : prev.categoryIds,
          }));
        }
        const categoryList = await request({ type: 'GET_CATEGORIES' });
        setCategories(categoryList);
      } catch (err) {
        setError(err instanceof Error ? err.message : String(err));
      }
    };
    loadInitialData();
  }, []);

  useEffect(() => {
    const collectPageData = async () => {
      try {
        const detection = await request({ type: 'REQUEST_PAGE_DATA' });
        if (detection) {
          setMedia(detection.media ?? []);
          setSourceUrl(detection.sourceUrl);
          setForm((prev) => ({
            ...prev,
            title: detection.title || prev.title,
            credit: detection.authorSuggestion ?? prev.credit,
          }));
        } else {
          const fallbackUrl = await getActiveTabUrl();
          setSourceUrl(fallbackUrl ?? '');
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : String(err));
      } finally {
        setLoading(false);
      }
    };
    collectPageData();
  }, []);

  useEffect(() => {
    setForm((prev) => {
      if (!media.length) {
        return prev.selectedMediaIndex === 0 ? prev : { ...prev, selectedMediaIndex: 0 };
      }
      if (prev.selectedMediaIndex >= media.length) {
        return { ...prev, selectedMediaIndex: 0 };
      }
      return prev;
    });
  }, [media.length]);

  const selectedMedia = useMemo(() => media[form.selectedMediaIndex] ?? null, [media, form.selectedMediaIndex]);

  const toggleCategory = (categoryId: number) => {
    setForm((prev) => {
      const exists = prev.categoryIds.includes(categoryId);
      return {
        ...prev,
        categoryIds: exists ? prev.categoryIds.filter((id) => id !== categoryId) : [...prev.categoryIds, categoryId],
      };
    });
  };

  const handleStatusChange = (status: PostStatus) => {
    setForm((prev) => ({ ...prev, status }));
  };

  const handleRefreshCategories = async () => {
    try {
      const refreshed = await request({ type: 'REFRESH_CATEGORIES' });
      setCategories(refreshed);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  const handlePublish = async () => {
    setSubmitting(true);
    setError(null);
    setSuccessLink(null);
    try {
      const payload = {
        title: form.title.trim(),
        credit: form.credit.trim(),
        status: form.status,
        categoryIds: form.categoryIds,
        media: selectedMedia,
        sourceUrl,
      };
      const response = await request({ type: 'PUBLISH_POST', payload });
      setSuccessLink(response.link);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenSettings = () => {
    chrome.runtime.openOptionsPage();
  };

  if (loading) {
    return (
      <div className="popup">
        <p className="muted-text">Collecting content…</p>
      </div>
    );
  }

  return (
    <div className="popup">
      <h1>WP DropShot</h1>

      <div className="field">
        <label htmlFor="title">Title</label>
        <input
          id="title"
          value={form.title}
          onChange={(event) => setForm((prev) => ({ ...prev, title: event.target.value }))}
          placeholder="Post title"
        />
      </div>

      <div className="field">
        <label>Media preview</label>
        <div className="media-preview">
          {selectedMedia ? (
            selectedMedia.type === 'image' ? (
              <img src={selectedMedia.url} alt={form.title} />
            ) : (
              <span>{selectedMedia.url}</span>
            )
          ) : (
            <span className="muted-text">No media detected. You can still publish.</span>
          )}
        </div>
        {media.length > 1 && (
          <div className="thumbnail-grid">
            {media.map((item, index) => (
              <button
                key={item.url}
                type="button"
                className={`thumbnail-button ${index === form.selectedMediaIndex ? 'selected' : ''}`}
                onClick={() => setForm((prev) => ({ ...prev, selectedMediaIndex: index }))}
              >
                {item.type === 'image' ? (
                  <img src={item.thumbnailUrl ?? item.url} alt={item.alt ?? 'Media option'} />
                ) : (
                  <span className="muted-text">Video</span>
                )}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="field">
        <label htmlFor="credit">Author / Credit</label>
        <input
          id="credit"
          value={form.credit}
          onChange={(event) => setForm((prev) => ({ ...prev, credit: event.target.value }))}
          placeholder="e.g., HeatlyBros"
        />
      </div>

      <div className="field">
        <label>Categories</label>
        <div className="category-list">
          {categories.length === 0 && <p className="muted-text">No categories loaded yet.</p>}
          {categories.map((category) => (
            <label key={category.id} className="category-item">
              <input
                type="checkbox"
                checked={form.categoryIds.includes(category.id)}
                onChange={() => toggleCategory(category.id)}
              />
              {category.name}
            </label>
          ))}
        </div>
        <button type="button" className="secondary-button" onClick={handleRefreshCategories}>
          Refresh categories
        </button>
      </div>

      <div className="field">
        <label htmlFor="sourceUrl">Source URL</label>
        <input id="sourceUrl" value={sourceUrl} readOnly />
      </div>

      <div className="status-toggle">
        <label>
          <input
            type="radio"
            name="status"
            value="draft"
            checked={form.status === 'draft'}
            onChange={() => handleStatusChange('draft')}
          />
          Draft
        </label>
        <label>
          <input
            type="radio"
            name="status"
            value="publish"
            checked={form.status === 'publish'}
            onChange={() => handleStatusChange('publish')}
          />
          Publish
        </label>
      </div>

      <div className="actions">
        <button type="button" className="primary-button" onClick={handlePublish} disabled={submitting}>
          {submitting ? 'Sending…' : form.status === 'publish' ? 'Publish' : 'Save Draft'}
        </button>
        <button type="button" className="secondary-button" onClick={handleOpenSettings}>
          Open Settings
        </button>
      </div>

      {error && (
        <div className="message error" role="alert">
          {error}
        </div>
      )}

      {successLink && (
        <div className="message success">
          Post created.{' '}
          <a href={successLink} target="_blank" rel="noreferrer">
            View post
          </a>
        </div>
      )}
    </div>
  );
}

export default App;

