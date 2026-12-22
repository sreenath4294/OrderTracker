import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import SegmentedControl from '../components/SegmentedControl';
import TextField from '../components/TextField';
import { useProducts } from '../hooks/useProducts';
import { createProduct, setProductActive, updateProduct } from '../services/productService';
import { settleWrite } from '../services/writeTracker';
import { formatDate, todayISO } from '../utils/dates';
import {
  currentPrice,
  priceHistoryOf,
  priceUnitText,
  upcomingPrices,
  validateEffectiveFrom,
  withScheduledPrice,
} from '../utils/productPricing';
import { EMPTY_PRODUCT_FORM, hasErrors, PACK_TYPES, productToFormValues, validateProduct } from '../utils/validation';
import { QUEUED_MESSAGE, writeErrorMessage } from '../utils/writeErrors';

const PACK_OPTIONS = [
  { value: PACK_TYPES.BAG, label: 'Bag' },
  { value: PACK_TYPES.BOX, label: 'Box' },
];

const WEIGHT_OPTIONS = [
  { value: 'fixed', label: 'Fixed weight' },
  { value: 'variable', label: 'Varies' },
];

// Add (/products/new) or edit (/products/:productId) a product.
export default function ProductFormPage() {
  const { productId } = useParams();
  const isNew = !productId;
  const navigate = useNavigate();
  const { products, loading } = useProducts();
  const product = isNew ? null : products.find((p) => p.id === productId);
  const today = todayISO();

  const [values, setValues] = useState(isNew ? { ...EMPTY_PRODUCT_FORM, effectiveFrom: today } : null);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isNew && product && values === null) setValues({ ...productToFormValues(product), effectiveFrom: today });
  }, [isNew, product, values, today]);

  if (!isNew && loading) return <p className="text-slate-600">Loading product…</p>;
  if (!isNew && !product) return <p className="alert alert-error">This product was not found.</p>;
  if (values === null) return null;

  const isBag = values.packType === PACK_TYPES.BAG;
  const isBox = values.packType === PACK_TYPES.BOX;
  const hasFixedWeight = isBox || (isBag && values.bagWeight === 'fixed');
  const active = isNew || product.active !== false;
  const enteredPrice = Number(String(values.price).replace(/,/g, ''));
  const priceChanged =
    !isNew && String(values.price).trim() !== '' && Number.isFinite(enteredPrice) && enteredPrice !== currentPrice(product, today);
  const upcoming = isNew ? [] : upcomingPrices(priceHistoryOf(product), today);

  const priceLabel = isBox ? 'Price per box (₹)' : isBag && values.bagWeight === 'fixed' ? 'Price per bag (₹)' : 'Price per kg (₹)';

  function update(field, value) {
    setValues((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: undefined }));
  }

  function finish(outcome, savedMessage) {
    navigate('/products', { replace: true, state: { flash: outcome === 'saved' ? savedMessage : QUEUED_MESSAGE } });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setFormError('');
    const { errors: found, data } = validateProduct(values, products, productId);
    if (priceChanged) {
      const dateError = validateEffectiveFrom(values.effectiveFrom, today);
      if (dateError) found.effectiveFrom = dateError;
    }
    setErrors(found);
    if (hasErrors(found)) return;

    setSaving(true);
    try {
      if (isNew) {
        await settleWrite(createProduct(data, today));
        finish('saved', `${data.name} added.`);
        return;
      }
      // A changed price is added to the history from its effective date. Earlier orders keep the old price.
      const history = priceChanged
        ? withScheduledPrice(priceHistoryOf(product), data.price, values.effectiveFrom)
        : priceHistoryOf(product);
      const outcome = await settleWrite(updateProduct(productId, data, history));
      finish(outcome, `${data.name} saved.`);
    } catch (err) {
      setFormError(writeErrorMessage(err));
      setSaving(false);
    }
  }

  async function handleToggleActive() {
    setFormError('');
    setSaving(true);
    try {
      const outcome = await settleWrite(setProductActive(productId, !active));
      finish(outcome, active ? `${product.name} deactivated.` : `${product.name} reactivated.`);
    } catch (err) {
      setFormError(writeErrorMessage(err));
      setSaving(false);
    }
  }

  return (
    <section>
      <h2 className="text-2xl font-bold text-cold">{isNew ? 'Add product' : 'Edit product'}</h2>
      {!active && <p className="alert alert-info mt-3">This product is inactive and cannot be added to new orders.</p>}

      <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-5">
        <TextField
          id="product-name"
          label="Name"
          value={values.name}
          onChange={(e) => update('name', e.target.value)}
          error={errors.name}
          autoComplete="off"
        />

        <SegmentedControl
          id="pack-type"
          label="Pack type"
          options={PACK_OPTIONS}
          value={values.packType}
          onChange={(value) => update('packType', value)}
          error={errors.packType}
        />

        {isBag && (
          <SegmentedControl
            id="bag-weight"
            label="Weight per bag"
            options={WEIGHT_OPTIONS}
            value={values.bagWeight}
            onChange={(value) => update('bagWeight', value)}
            error={errors.bagWeight}
          />
        )}

        {hasFixedWeight && (
          <TextField
            id="fixed-weight"
            label={isBox ? 'Fixed weight per box (kg)' : 'Fixed weight per bag (kg)'}
            inputMode="decimal"
            value={values.fixedWeight}
            onChange={(e) => update('fixedWeight', e.target.value)}
            error={errors.fixedWeight}
            hint={isBox ? 'Every box of this product weighs this much on orders.' : 'Every bag of this product weighs this much on orders.'}
            autoComplete="off"
          />
        )}

        <TextField
          id="price"
          label={priceLabel}
          inputMode="decimal"
          value={values.price}
          onChange={(e) => update('price', e.target.value)}
          error={errors.price}
          hint={`Price ${priceUnitText(values.packType, values.bagWeight)}.`}
          autoComplete="off"
        />

        {priceChanged && (
          <TextField
            id="effective-from"
            label="New price applies from"
            type="date"
            min={today}
            value={values.effectiveFrom}
            onChange={(e) => update('effectiveFrom', e.target.value)}
            error={errors.effectiveFrom}
            hint="Orders created on or after this date are billed at the new price. Earlier orders keep their price."
          />
        )}

        {upcoming.length > 0 && (
          <p className="alert alert-info">
            Scheduled: {upcoming.map((u) => `₹${u.price} from ${formatDate(u.effectiveFrom)}`).join(', ')}.
          </p>
        )}

        {formError && (
          <p role="alert" className="alert alert-error">
            {formError}
          </p>
        )}

        <div className="flex gap-2">
          <button type="submit" className="btn btn-primary flex-1" disabled={saving || loading}>
            {saving ? 'Saving…' : 'Save'}
          </button>
          <button type="button" className="btn btn-secondary flex-1" onClick={() => navigate('/products')} disabled={saving}>
            Cancel
          </button>
        </div>
      </form>

      {!isNew && (
        <div className="mt-8 border-t border-rime pt-5">
          <button type="button" className="btn btn-secondary w-full" onClick={handleToggleActive} disabled={saving}>
            {active ? 'Deactivate product' : 'Reactivate product'}
          </button>
          <p className="field-hint">
            {active
              ? 'Inactive products stay on existing orders but cannot be added to new ones.'
              : 'Reactivated products can be added to new orders again.'}
          </p>
        </div>
      )}
    </section>
  );
}
