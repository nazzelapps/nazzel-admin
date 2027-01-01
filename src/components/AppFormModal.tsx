import { useEffect, useState, type FormEvent, type KeyboardEvent } from 'react';
import { Loader2, Plus, Trash2, X } from 'lucide-react';
import {
  PLATFORM_OPTIONS,
  type AppFormErrors,
  type AppFormValues,
  type NazzelApp,
  type NazzelAppPayload,
} from '../types/app';
import {
  addFeatureItem,
  appToFormValues,
  buildAppPayload,
  getCategoryOptions,
  removeFeatureItem,
  validateAppForm,
} from '../utils/appLogic';
import { AppIconPreview } from './AppIconPreview';

interface AppFormModalProps {
  open: boolean;
  editingApp: NazzelApp | null;
  existingApps: NazzelApp[];
  saving: boolean;
  submitError: string;
  onClose: () => void;
  onSubmit: (payload: NazzelAppPayload) => Promise<void>;
}

export function AppFormModal({
  open,
  editingApp,
  existingApps,
  saving,
  submitError,
  onClose,
  onSubmit,
}: AppFormModalProps) {
  const [values, setValues] = useState<AppFormValues>(() => appToFormValues(editingApp));
  const [featureDraft, setFeatureDraft] = useState('');
  const [errors, setErrors] = useState<AppFormErrors>({});

  useEffect(() => {
    if (open) {
      setValues(appToFormValues(editingApp));
      setFeatureDraft('');
      setErrors({});
    }
  }, [open, editingApp]);

  useEffect(() => {
    if (!open) return;
    function handleKeyDown(event: globalThis.KeyboardEvent) {
      if (event.key === 'Escape' && !saving) {
        onClose();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, saving, onClose]);

  if (!open) return null;

  const categoryOptions = getCategoryOptions(values.category, existingApps);
  const isEditing = Boolean(editingApp);

  function setField<K extends keyof AppFormValues>(field: K, value: AppFormValues[K]) {
    setValues((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  }

  function handleAddFeature() {
    const trimmed = featureDraft.trim();
    if (!trimmed) return;
    const nextFeatures = addFeatureItem(values.features, trimmed);
    setField('features', nextFeatures);
    setFeatureDraft('');
  }

  function handleFeatureKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Enter') {
      event.preventDefault();
      handleAddFeature();
    }
  }

  function handleRemoveFeature(index: number) {
    setField('features', removeFeatureItem(values.features, index));
  }

  async function handleFormSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const pendingFeatures = featureDraft.trim()
      ? addFeatureItem(values.features, featureDraft)
      : values.features;

    const candidateValues: AppFormValues = {
      ...values,
      features: pendingFeatures,
    };

    if (pendingFeatures !== values.features) {
      setValues(candidateValues);
      setFeatureDraft('');
    }

    const validationErrors = validateAppForm(candidateValues);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setErrors({});
    await onSubmit(buildAppPayload(candidateValues));
  }

  const inputBaseClass =
    'w-full h-10 px-3 text-sm bg-[var(--color-surface)] border border-[var(--color-line-strong)] rounded-md text-[var(--color-ink)] placeholder:text-[var(--color-ink-muted)] focus:border-[var(--color-brand)] focus:outline-none disabled:opacity-60';

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#0f1714]/45 p-0 sm:p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !saving) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="app-form-title"
        className="w-full sm:max-w-2xl max-h-[92vh] sm:max-h-[88vh] flex flex-col bg-[var(--color-surface)] border border-[var(--color-line)] rounded-t-xl sm:rounded-xl overflow-hidden"
      >
        <div className="flex items-center justify-between gap-4 px-5 sm:px-6 py-4 border-b border-[var(--color-line)] shrink-0">
          <h2 id="app-form-title" className="text-lg font-bold text-[var(--color-ink)]">
            {isEditing ? `تعديل ${editingApp?.nameAr || 'التطبيق'}` : 'إضافة تطبيق جديد'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="إغلاق النموذج"
            className="w-9 h-9 inline-flex items-center justify-center rounded-md text-[var(--color-ink-secondary)] hover:bg-[var(--color-surface-subtle)] hover:text-[var(--color-ink)] transition-colors disabled:opacity-50"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleFormSubmit} noValidate className="flex flex-col flex-1 min-h-0">
          <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-5 space-y-5">
            {submitError && (
              <div
                role="alert"
                className="text-sm text-[var(--color-danger)] bg-[var(--color-danger-soft)] border border-[#f0cbc6] rounded-md px-3.5 py-2.5 leading-relaxed"
              >
                {submitError}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="field-nameAr" className="block text-sm font-medium text-[var(--color-ink)] mb-1.5">
                  الاسم بالعربية <span className="text-[var(--color-danger)]">*</span>
                </label>
                <input
                  id="field-nameAr"
                  type="text"
                  value={values.nameAr}
                  onChange={(e) => setField('nameAr', e.target.value)}
                  placeholder="مثال: مفكرة نزّل"
                  disabled={saving}
                  className={inputBaseClass}
                />
                {errors.nameAr && (
                  <p className="mt-1 text-xs text-[var(--color-danger)]">{errors.nameAr}</p>
                )}
              </div>

              <div>
                <label htmlFor="field-nameEn" className="block text-sm font-medium text-[var(--color-ink)] mb-1.5">
                  الاسم بالإنجليزية <span className="text-[var(--color-danger)]">*</span>
                </label>
                <input
                  id="field-nameEn"
                  type="text"
                  dir="ltr"
                  value={values.nameEn}
                  onChange={(e) => setField('nameEn', e.target.value)}
                  placeholder="Nazzel Notes"
                  disabled={saving}
                  className={`${inputBaseClass} text-left`}
                />
                {errors.nameEn && (
                  <p className="mt-1 text-xs text-[var(--color-danger)]">{errors.nameEn}</p>
                )}
              </div>
            </div>

            <div>
              <label htmlFor="field-taglineAr" className="block text-sm font-medium text-[var(--color-ink)] mb-1.5">
                وصف مختصر <span className="text-[var(--color-danger)]">*</span>
              </label>
              <input
                id="field-taglineAr"
                type="text"
                value={values.taglineAr}
                onChange={(e) => setField('taglineAr', e.target.value)}
                placeholder="سطر واحد يوضح فكرة التطبيق"
                disabled={saving}
                className={inputBaseClass}
              />
              {errors.taglineAr && (
                <p className="mt-1 text-xs text-[var(--color-danger)]">{errors.taglineAr}</p>
              )}
            </div>

            <div>
              <label htmlFor="field-descriptionAr" className="block text-sm font-medium text-[var(--color-ink)] mb-1.5">
                الوصف الكامل <span className="text-[var(--color-danger)]">*</span>
              </label>
              <textarea
                id="field-descriptionAr"
                rows={4}
                value={values.descriptionAr}
                onChange={(e) => setField('descriptionAr', e.target.value)}
                placeholder="اشرح ماذا يفعل التطبيق ولمن يناسب..."
                disabled={saving}
                className="w-full px-3 py-2.5 text-sm bg-[var(--color-surface)] border border-[var(--color-line-strong)] rounded-md text-[var(--color-ink)] placeholder:text-[var(--color-ink-muted)] focus:border-[var(--color-brand)] focus:outline-none disabled:opacity-60 leading-relaxed resize-y"
              />
              {errors.descriptionAr && (
                <p className="mt-1 text-xs text-[var(--color-danger)]">{errors.descriptionAr}</p>
              )}
            </div>

            <fieldset disabled={saving}>
              <legend className="block text-sm font-medium text-[var(--color-ink)] mb-2">
                المنصة <span className="text-[var(--color-danger)]">*</span>
              </legend>
              <div className="grid grid-cols-3 gap-2.5">
                {PLATFORM_OPTIONS.map((option) => {
                  const checked = values.platform === option.value;
                  return (
                    <label
                      key={option.value}
                      className={`h-11 px-3 flex items-center justify-center gap-2 rounded-md border text-sm font-medium cursor-pointer transition-colors select-none whitespace-nowrap ${
                        checked
                          ? 'border-[var(--color-brand)] bg-[var(--color-brand-soft)] text-[var(--color-brand-active)]'
                          : 'border-[var(--color-line-strong)] bg-[var(--color-surface)] text-[var(--color-ink-secondary)] hover:bg-[var(--color-surface-subtle)] hover:text-[var(--color-ink)]'
                      } ${saving ? 'opacity-60 cursor-not-allowed' : ''}`}
                    >
                      <input
                        type="radio"
                        name="platform"
                        value={option.value}
                        checked={checked}
                        onChange={() => setField('platform', option.value)}
                        className="w-4 h-4 accent-[var(--color-brand)] shrink-0"
                      />
                      <span>{option.labelAr}</span>
                    </label>
                  );
                })}
              </div>
              {errors.platform && (
                <p role="alert" className="mt-1.5 text-xs text-[var(--color-danger)]">
                  {errors.platform}
                </p>
              )}
            </fieldset>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label htmlFor="field-category" className="block text-sm font-medium text-[var(--color-ink)] mb-1.5">
                  التصنيف <span className="text-[var(--color-danger)]">*</span>
                </label>
                <select
                  id="field-category"
                  value={values.category}
                  onChange={(e) => setField('category', e.target.value)}
                  disabled={saving}
                  className={inputBaseClass}
                >
                  {categoryOptions.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
                {errors.category && (
                  <p className="mt-1 text-xs text-[var(--color-danger)]">{errors.category}</p>
                )}
              </div>

              <div>
                <label htmlFor="field-version" className="block text-sm font-medium text-[var(--color-ink)] mb-1.5">
                  الإصدار <span className="text-[var(--color-danger)]">*</span>
                </label>
                <input
                  id="field-version"
                  type="text"
                  dir="ltr"
                  value={values.version}
                  onChange={(e) => setField('version', e.target.value)}
                  placeholder="1.0.0"
                  disabled={saving}
                  className={`${inputBaseClass} font-mono text-left tabular-nums`}
                />
                {errors.version && (
                  <p className="mt-1 text-xs text-[var(--color-danger)]">{errors.version}</p>
                )}
              </div>

              <div>
                <label htmlFor="field-sizeMb" className="block text-sm font-medium text-[var(--color-ink)] mb-1.5">
                  الحجم (MB) <span className="text-[var(--color-danger)]">*</span>
                </label>
                <input
                  id="field-sizeMb"
                  type="number"
                  step="any"
                  min="0.1"
                  dir="ltr"
                  value={values.sizeMb}
                  onChange={(e) => setField('sizeMb', e.target.value)}
                  placeholder="24.5"
                  disabled={saving}
                  className={`${inputBaseClass} font-mono text-left tabular-nums`}
                />
                {errors.sizeMb && (
                  <p className="mt-1 text-xs text-[var(--color-danger)]">{errors.sizeMb}</p>
                )}
              </div>
            </div>

            <div className="pt-2 border-t border-[var(--color-line)]">
              <label htmlFor="field-feature-draft" className="block text-sm font-medium text-[var(--color-ink)] mb-1.5">
                المميزات
              </label>
              <div className="flex gap-2">
                <input
                  id="field-feature-draft"
                  type="text"
                  value={featureDraft}
                  onChange={(e) => setFeatureDraft(e.target.value)}
                  onKeyDown={handleFeatureKeyDown}
                  placeholder="اكتب ميزة ثم اضغط إضافة"
                  disabled={saving}
                  className={inputBaseClass}
                />
                <button
                  type="button"
                  onClick={handleAddFeature}
                  disabled={saving || !featureDraft.trim()}
                  className="h-10 px-4 inline-flex items-center gap-1.5 text-sm font-medium text-[var(--color-brand)] border border-[var(--color-brand)] bg-[var(--color-surface)] hover:bg-[var(--color-brand-soft)] rounded-md transition-colors disabled:opacity-45 whitespace-nowrap shrink-0"
                >
                  <Plus size={16} aria-hidden="true" />
                  <span>إضافة</span>
                </button>
              </div>
              {errors.features && (
                <p className="mt-1 text-xs text-[var(--color-danger)]">{errors.features}</p>
              )}

              {values.features.length > 0 ? (
                <ul className="mt-3 divide-y divide-[var(--color-line)] border-t border-b border-[var(--color-line)]">
                  {values.features.map((feature, index) => (
                    <li
                      key={`${feature}-${index}`}
                      className="flex items-center justify-between gap-3 py-2 text-sm text-[var(--color-ink)]"
                    >
                      <span className="min-w-0 break-words">{feature}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveFeature(index)}
                        disabled={saving}
                        aria-label={`حذف الميزة: ${feature}`}
                        className="w-8 h-8 inline-flex items-center justify-center rounded-md text-[var(--color-ink-muted)] hover:text-[var(--color-danger)] hover:bg-[var(--color-danger-soft)] transition-colors shrink-0"
                      >
                        <Trash2 size={15} />
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 text-xs text-[var(--color-ink-muted)]">
                  لم تتم إضافة مميزات بعد.
                </p>
              )}
            </div>

            <div className="pt-2 border-t border-[var(--color-line)] space-y-4">
              <div className="flex items-start gap-3">
                <AppIconPreview
                  src={values.iconUrl}
                  alt={values.nameAr ? `أيقونة ${values.nameAr}` : 'معاينة الأيقونة'}
                  size="lg"
                />
                <div className="flex-1 min-w-0">
                  <label htmlFor="field-iconUrl" className="block text-sm font-medium text-[var(--color-ink)] mb-1.5">
                    رابط الأيقونة
                  </label>
                  <input
                    id="field-iconUrl"
                    type="text"
                    dir="ltr"
                    value={values.iconUrl}
                    onChange={(e) => setField('iconUrl', e.target.value)}
                    placeholder="https://example.com/icon.png"
                    disabled={saving}
                    className={`${inputBaseClass} font-mono text-left text-xs`}
                  />
                  {errors.iconUrl && (
                    <p className="mt-1 text-xs text-[var(--color-danger)]">{errors.iconUrl}</p>
                  )}
                </div>
              </div>

              <div>
                <label htmlFor="field-downloadUrl" className="block text-sm font-medium text-[var(--color-ink)] mb-1.5">
                  رابط التحميل <span className="text-xs font-normal text-[var(--color-ink-muted)]">(اختياري)</span>
                </label>
                <input
                  id="field-downloadUrl"
                  type="text"
                  dir="ltr"
                  value={values.downloadUrl}
                  onChange={(e) => setField('downloadUrl', e.target.value)}
                  placeholder="https://example.com/downloads/app.apk"
                  disabled={saving}
                  className={`${inputBaseClass} font-mono text-left text-xs`}
                />
                {errors.downloadUrl ? (
                  <p className="mt-1 text-xs text-[var(--color-danger)]">{errors.downloadUrl}</p>
                ) : (
                  <p className="mt-1 text-xs text-[var(--color-ink-muted)]">
                    سيبه فاضي لو التطبيق لسه «قريباً» (مفيش ملف تحميل بعد).
                  </p>
                )}
              </div>
            </div>

            <div className="pt-2 border-t border-[var(--color-line)]">
              <label className="flex items-center justify-between gap-4 cursor-pointer py-1">
                <div>
                  <span className="block text-sm font-medium text-[var(--color-ink)]">
                    نشر التطبيق
                  </span>
                  <span className="block text-xs text-[var(--color-ink-muted)] mt-0.5">
                    {values.isPublished
                      ? 'سيكون التطبيق مرئياً للجمهور فور الحفظ.'
                      : 'سيُحفظ التطبيق كمخفي ولن يظهر في الموقع العام.'}
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={values.isPublished}
                  onChange={(e) => setField('isPublished', e.target.checked)}
                  disabled={saving}
                  className="w-5 h-5 accent-[var(--color-brand)] cursor-pointer shrink-0"
                />
              </label>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 px-5 sm:px-6 py-4 border-t border-[var(--color-line)] bg-[var(--color-surface)] shrink-0">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="h-10 px-4 text-sm font-medium text-[var(--color-ink)] border border-[var(--color-line-strong)] bg-[var(--color-surface)] hover:bg-[var(--color-surface-subtle)] rounded-md transition-colors disabled:opacity-50 whitespace-nowrap"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={saving}
              className="h-10 px-5 inline-flex items-center justify-center gap-2 text-sm font-semibold text-white bg-[var(--color-brand)] hover:bg-[var(--color-brand-hover)] active:bg-[var(--color-brand-active)] rounded-md transition-colors disabled:opacity-70 whitespace-nowrap"
            >
              {saving && <Loader2 size={15} className="animate-spin" aria-hidden="true" />}
              <span>{saving ? 'جارٍ الحفظ...' : isEditing ? 'حفظ التعديلات' : 'إضافة التطبيق'}</span>
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
