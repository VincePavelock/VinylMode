import './RecordCrate.css';

/** An empty walnut browse crate, as in a record store. Decorative. */
export function RecordCrate() {
  return (
    <div className="vm-crate" aria-hidden="true">
      <div className="vm-crate__inside">
        <span className="vm-crate__divider" />
      </div>
      <div className="vm-crate__front">
        <span className="vm-crate__handle" />
      </div>
      <div className="vm-crate__shadow" />
    </div>
  );
}
