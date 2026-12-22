import { applyProductToLine, previewLine } from '../utils/orderForm';
import { formatCurrencyPrecise, formatWeight } from '../utils/format';
import { sortByName } from '../utils/text';

/**
 * One product line on the order form.
 * Box lines: quantity in boxes, weight locked to the product's fixed weight, price per box.
 * Bag lines: quantity in bags, weight per bag entered (required), price per kg.
 */
export default function OrderLineEditor({ line, index, products, keepProductIds, errors = {}, onChange, onRemove, canRemove }) {
  const choices = sortByName(products.filter((p) => p.active !== false || keepProductIds.has(p.id)));
  const bags = choices.filter((p) => p.packType === 'bag');
  const boxes = choices.filter((p) => p.packType === 'box');
  const isBox = line.packType === 'box';
  const { lineWeight, lineTotal } = previewLine(line);
  const id = (field) => `${line.key}-${field}`;

  function selectProduct(productId) {
    const product = products.find((p) => p.id === productId);
    if (product) onChange(applyProductToLine(line, product));
    else onChange({ ...line, productId: '', productName: '', packType: '', weightPerUnit: '', unitPrice: '' });
  }

  function set(field, value) {
    onChange({ ...line, [field]: value });
  }

  return (
    <div className="rounded-lg border border-rime bg-white p-3">
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold uppercase tracking-wide text-slate-600">Line {index + 1}</p>
        {canRemove && (
          <button type="button" className="btn px-3 text-red-700 hover:bg-red-50" onClick={onRemove}>
            Remove
          </button>
        )}
      </div>

      <label htmlFor={id('product')} className="field-label mt-1">
        Product
      </label>
      <select
        id={id('product')}
        className={`field-input ${errors.productId ? 'field-input-error' : ''}`}
        value={line.productId}
        onChange={(e) => selectProduct(e.target.value)}
      >
        <option value="">Select a product…</option>
        {bags.length > 0 && (
          <optgroup label="Bags (price per kg)">
            {bags.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
                {p.active === false ? ' (inactive)' : ''}
              </option>
            ))}
          </optgroup>
        )}
        {boxes.length > 0 && (
          <optgroup label="Boxes (price per box)">
            {boxes.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
                {p.active === false ? ' (inactive)' : ''}
              </option>
            ))}
          </optgroup>
        )}
      </select>
      {errors.productId && <p className="field-error">{errors.productId}</p>}

      {line.productId && (
        <>
          <div className="mt-3 grid grid-cols-3 gap-2">
            <div>
              <label htmlFor={id('qty')} className="field-label">
                {isBox ? 'Boxes' : 'Bags'}
              </label>
              <input
                id={id('qty')}
                inputMode="numeric"
                autoComplete="off"
                className={`field-input ${errors.quantity ? 'field-input-error' : ''}`}
                value={line.quantity}
                onChange={(e) => set('quantity', e.target.value)}
              />
            </div>
            <div>
              <label htmlFor={id('weight')} className="field-label">
                {isBox ? 'Kg per box' : 'Kg per bag'}
              </label>
              <input
                id={id('weight')}
                inputMode="decimal"
                autoComplete="off"
                className={`field-input ${errors.weightPerUnit ? 'field-input-error' : ''} ${isBox ? 'bg-frost text-slate-600' : ''}`}
                value={line.weightPerUnit}
                onChange={(e) => set('weightPerUnit', e.target.value)}
                readOnly={isBox}
                aria-readonly={isBox}
              />
            </div>
            <div>
              <label htmlFor={id('price')} className="field-label">
                {isBox ? '₹ per box' : '₹ per kg'}
              </label>
              <input
                id={id('price')}
                inputMode="decimal"
                autoComplete="off"
                className={`field-input ${errors.unitPrice ? 'field-input-error' : ''}`}
                value={line.unitPrice}
                onChange={(e) => set('unitPrice', e.target.value)}
              />
            </div>
          </div>
          {[errors.quantity, errors.weightPerUnit, errors.unitPrice].filter(Boolean).map((message) => (
            <p key={message} className="field-error">
              {message}
            </p>
          ))}
          {isBox && <p className="field-hint">Box weight is fixed for this product.</p>}

          <p className="mt-2 flex justify-between border-t border-rime pt-2 text-sm">
            <span className="text-slate-600">{formatWeight(lineWeight)}</span>
            <span className="font-semibold">{formatCurrencyPrecise(lineTotal)}</span>
          </p>
        </>
      )}
    </div>
  );
}
