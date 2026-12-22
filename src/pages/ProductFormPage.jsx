import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import SegmentedControl from '../components/SegmentedControl';
import TextField from '../components/TextField';
import { useProducts } from '../hooks/useProducts';
import { createProduct, setProductActive, updateProduct } from '../services/productService';
import { settleWrite } from '../services/writeTracker';
import {
  EMPTY_PRODUCT_FORM,
  hasErrors,
  PACK_TYPES,
  productToFormValues,
  validateProduct,
} from '../utils/validation';
import { QUEUED_MESSAGE, writeErrorMessage } from '../utils/writeErrors';

const PACK_OPTIONS = [
  { value: PACK_TYPES.BAG, label: 'Bag' },
  { value: PACK_TYPES.BOX, label: 'Box' },
];

// Add (/products/new) or edit (/products/:productId) a product.
export default function ProductFormPage() {
  const { productId } = useParams();
  const isNew = !productId;
  const navigate = useNavigate();
  const { products, loading } = useProducts();
  const product = isNew ? null : products.find((p) => p.id === productId);

  const [values, setValues] = useState(isNew ? { ...EMPTY_PRODUCT_FORM } : null);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  // Fill the form once the product has loaded. Later live changes do not overwrite what is being typed.
  useEffect(() => {
    if (!isNew && product && values === null) setValues(productToFormValues(product));
  }, [isNew, product, values]);

  if (!isNew && loading) return <p className="text-slate-600">Loading product…</p>;
  if (!isNew && !product) return <p className="alert alert-error">This product was not found.</p>;
  if (values === null) return null;

  const isBox = values.packType === PACK_TYPES.BOX;
  const active = isNew || product.active !== false;

  function update(field, value) {
    setValues((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: undefined }));
  }

  function finish(outcome, savedMessage) {
    navigate('/products', {
      replace: true,
      state: { flash: outcome === 'saved' ? savedMessage : QUEUED_MESSAGE },
    });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setFormError('');
    const { errors: found, data } = validateProduct(values, products, productId);
    setErrors(found);
    if (hasErrors(found)) return;

    setSaving(true);
    try {
      const outcome = await settleWrite(isNew ? createProduct(data) : updateProduct(productId, data));
      finish(outcome, isNew ? `${data.name} added.` : `${data.name} saved.`);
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

        {isBox && (
          <TextField
            id="fixed-weight"
            label="Fixed weight per box (kg)"
            inputMode="decimal"
            value={values.fixedWeight}
            onChange={(e) => update('fixedWeight', e.target.value)}
            error={errors.fixedWeight}
            hint="Every box of this product weighs this much on orders."
            autoComplete="off"
          />
        )}

        <TextField
          id="price"
          label={isBox ? 'Price per box (₹)' : 'Price per kg (₹)'}
          inputMode="decimal"
          value={values.price}
          onChange={(e) => update('price', e.target.value)}
          error={errors.price}
          hint={
            isBox
              ? 'Order line total = boxes × price per box.'
              : 'Bag weight is entered on each order. Line total = weight × price per kg.'
          }
          autoComplete="off"
        />

        {formError && (
          <p role="alert" className="alert alert-error">
            {formError}
          </p>
        )}

        <div className="flex gap-2">
          <button type="submit" className="btn btn-primary flex-1" disabled={saving || loading}>
            {saving ? 'Saving…' : 'Save'}
          </button>
          <button
            type="button"
            className="btn btn-secondary flex-1"
            onClick={() => navigate('/products')}
            disabled={saving}
          >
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
