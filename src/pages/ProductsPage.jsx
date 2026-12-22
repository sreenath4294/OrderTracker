import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import EmptyState from '../components/EmptyState';
import FlashMessage from '../components/FlashMessage';
import SearchInput from '../components/SearchInput';
import SegmentedControl from '../components/SegmentedControl';
import StatusBadge from '../components/StatusBadge';
import { useProducts } from '../hooks/useProducts';
import { formatCurrency, formatWeight } from '../utils/format';
import { matchesQuery, sortByName } from '../utils/text';
import { describeProduct, priceUnitText } from '../utils/productPricing';

const STATUS_OPTIONS = [
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
  { value: 'all', label: 'All' },
];

function isActive(product) {
  return product.active !== false;
}

export default function ProductsPage() {
  const { products, loading, error } = useProducts();
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('active');

  const visible = useMemo(
    () =>
      sortByName(products).filter(
        (product) =>
          (status === 'all' || (status === 'active') === isActive(product)) &&
          matchesQuery(query, [product.name]),
      ),
    [products, query, status],
  );

  return (
    <section>
      <FlashMessage />

      <div className="flex gap-2">
        <div className="flex-1">
          <SearchInput
            id="product-search"
            label="Search products"
            placeholder="Search products"
            value={query}
            onChange={setQuery}
          />
        </div>
        <Link to="/products/new" className="btn btn-primary shrink-0">
          Add
        </Link>
      </div>

      <div className="mt-3">
        <SegmentedControl options={STATUS_OPTIONS} value={status} onChange={setStatus} />
      </div>

      {error && <p className="alert alert-error mt-4">{error}</p>}

      {loading ? (
        <p className="mt-6 text-slate-600">Loading products…</p>
      ) : visible.length === 0 ? (
        <EmptyState>
          {products.length === 0 ? 'No products yet. Tap Add to create the first one.' : 'No products match.'}
        </EmptyState>
      ) : (
        <ul className="list-card mt-4">
          {visible.map((product) => {
            const box = product.packType === 'box';
            return (
              <li key={product.id}>
                <Link to={`/products/${product.id}`} className="list-row">
                  <div className="min-w-0 flex-1">
                    <p className={`truncate font-semibold ${isActive(product) ? '' : 'text-slate-500'}`}>
                      {product.name}
                    </p>
                    <p className="text-sm text-slate-600">
                      {describeProduct(product)}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="font-semibold">{formatCurrency(product.price)}</p>
                    <p className="text-sm text-slate-600">{priceUnitText(product.packType, product.bagWeight)}</p>
                    {!isActive(product) && <StatusBadge />}
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
