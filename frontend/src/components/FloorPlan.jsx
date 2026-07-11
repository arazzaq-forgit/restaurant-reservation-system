// A lightweight visual floor plan: each table is drawn as a shape sized
// roughly by seating capacity (circles for intimate 2-tops, rounded
// squares for larger tables), color-coded by status. Purely illustrative
// (not drag-and-drop / positioned), but gives admins an at-a-glance feel
// for the room instead of just a list.
export default function FloorPlan({ tables, onSelect, selectedId }) {
  return (
    <div className="floor-plan">
      {tables.map((t) => {
        const size = 52 + Math.min(t.capacity, 10) * 6;
        const round = t.capacity <= 2 ? '50%' : '18px';
        const clickable = typeof onSelect === 'function';
        return (
          <button
            type="button"
            key={t._id}
            className={`floor-table ${t.isActive ? 'active' : 'inactive'} ${selectedId === t._id ? 'selected' : ''}`}
            style={{ width: size, height: size, borderRadius: round }}
            onClick={clickable ? () => onSelect(t) : undefined}
            disabled={!clickable}
            title={`Table ${t.tableNumber} · seats ${t.capacity}${t.isActive ? '' : ' · inactive'}`}
          >
            <span className="floor-table-num">№{t.tableNumber}</span>
            <span className="floor-table-cap">{t.capacity} seats</span>
          </button>
        );
      })}
    </div>
  );
}
