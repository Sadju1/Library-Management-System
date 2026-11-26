import { useEffect, useRef, useState } from 'react'
import { getOffices, updateOffice, deleteOffice } from '../api/clinicApi'
import './OfficeForm.css'

// Kigali Clinic OfficeController endpoints used here:
//   GET    /api/office/all    every office
//   PUT    /api/office/{id}   body { name, officeNumber }
//   DELETE /api/office/{id}
const MAX_INT = 2147483647 // officeNumber is a Java int

function isValidNumber(value) {
    const number = Number(value);
    return value !== "" && Number.isInteger(number) && number > 0 && number <= MAX_INT;
}

function OfficeList() {

    const [offices, setOffices] = useState([]);
    const [listError, setListError] = useState("");
    const [listLoaded, setListLoaded] = useState(false);
    const [search, setSearch] = useState("");

    // Row being edited (only one at a time)
    const [editingId, setEditingId] = useState(null);
    const [editName, setEditName] = useState("");
    const [editNumber, setEditNumber] = useState("");

    const [busyId, setBusyId] = useState(null);
    const [actionError, setActionError] = useState("");

    // Success notification, shown only after the backend confirms.
    const [notice, setNotice] = useState("");
    const noticeTimer = useRef(null);

    function showNotice(text) {
        clearTimeout(noticeTimer.current);
        setNotice(text);
        noticeTimer.current = setTimeout(() => setNotice(""), 4000);
    }

    useEffect(() => () => clearTimeout(noticeTimer.current), []);

    function applyOffices(data) {
        const list = Array.isArray(data) ? data : [];
        list.sort((a, b) => a.officeNumber - b.officeNumber);
        setOffices(list);
        setListError("");
        setListLoaded(true);
    }

    function applyListError(err) {
        setOffices([]); // never show stale data after a failure
        setListError(err.message);
        setListLoaded(true);
    }

    function refreshOffices() {
        return getOffices().then(applyOffices, applyListError);
    }

    useEffect(() => {
        getOffices().then(applyOffices, applyListError);
    }, []);

    // Filter by office name or office number
    const term = search.trim().toLowerCase();
    const visibleOffices = term === ""
        ? offices
        : offices.filter((o) =>
            (o.name ?? "").toLowerCase().includes(term) || String(o.officeNumber).includes(term));

    function startEdit(office) {
        setEditingId(office.id);
        setEditName(office.name ?? "");
        setEditNumber(String(office.officeNumber));
        setActionError("");
    }

    function cancelEdit() {
        setEditingId(null);
        setActionError("");
    }

    async function handleUpdate(office) {
        if (busyId) return;
        if (!editName.trim() || !isValidNumber(editNumber)) {
            setActionError("Please enter an office name and a whole office number greater than 0.");
            return;
        }

        const number = Number(editNumber);
        if (offices.some((o) => o.id !== office.id && o.officeNumber === number)) {
            setActionError("Office number " + number + " is already used by another office.");
            return;
        }

        setBusyId(office.id);
        setActionError("");
        try {
            await updateOffice(office.id, { name: editName.trim(), officeNumber: number });
            setEditingId(null);
            showNotice("Office updated successfully!");
            refreshOffices();
        } catch (err) {
            // A duplicate office number breaks the database's unique rule,
            // which the backend reports as HTTP 500.
            setActionError(err.status === 500
                ? "Could not update the office. Office number " + number + " may already exist."
                : "Could not update the office: " + err.message);
        } finally {
            setBusyId(null);
        }
    }

    async function handleDelete(office) {
        if (busyId) return;
        if (!window.confirm(`Delete office ${office.officeNumber} - ${office.name}?`)) return;

        setBusyId(office.id);
        setActionError("");
        try {
            await deleteOffice(office.id);
            if (editingId === office.id) setEditingId(null);
            showNotice("Office deleted successfully!");
            refreshOffices();
        } catch (err) {
            // An office still assigned to a doctor is protected by the database
            // (foreign key), which the backend reports as HTTP 500.
            setActionError(err.status === 500
                ? "Could not delete office " + office.officeNumber + ". It is assigned to a doctor."
                : "Could not delete the office: " + err.message);
        } finally {
            setBusyId(null);
        }
    }

  return (
    <div className="office-page">
        {notice && <div className="office-notice" role="status">{notice}</div>}

        <main className="office-container office-container-wide">
            <h1 className="office-title">All Offices</h1>

            <section className="office-section">
                <div className="office-field">
                    <label htmlFor="office-search">Search</label>
                    <input id="office-search" type="search"
                        placeholder="Search by office name or number"
                        value={search}
                        onChange={e => setSearch(e.target.value)} />
                </div>
                {actionError && <p className="office-error" role="alert">{actionError}</p>}
            </section>

            <section className="office-section">
                {!listLoaded && <p className="office-muted">Loading offices...</p>}
                {listError && <p className="office-error" role="alert">Could not load offices: {listError}</p>}
                {listLoaded && !listError && offices.length === 0 && (
                    <p className="office-muted">No offices have been registered yet.</p>
                )}
                {offices.length > 0 && visibleOffices.length === 0 && (
                    <p className="office-muted">No offices match "{search.trim()}".</p>
                )}
                {visibleOffices.length > 0 && (
                    <table className="office-table">
                        <thead>
                            <tr><th>Office Number</th><th>Office Name</th><th className="office-actions-cell">Action</th></tr>
                        </thead>
                        <tbody>
                            {visibleOffices.map((office) => editingId === office.id ? (
                                <tr key={office.id}>
                                    <td>
                                        <input className="office-table-input" type="number" min="1"
                                            aria-label="Office number"
                                            value={editNumber}
                                            onChange={e => setEditNumber(e.target.value)} />
                                    </td>
                                    <td>
                                        <input className="office-table-input" type="text" maxLength={255}
                                            aria-label="Office name"
                                            value={editName}
                                            onChange={e => setEditName(e.target.value)} />
                                    </td>
                                    <td className="office-actions-cell">
                                        <button type="button" className="office-button office-button-small"
                                            onClick={() => handleUpdate(office)} disabled={busyId === office.id}>
                                            {busyId === office.id ? "Saving..." : "Save"}
                                        </button>
                                        <button type="button" className="office-button office-button-small office-button-plain"
                                            onClick={cancelEdit} disabled={busyId === office.id}>
                                            Cancel
                                        </button>
                                    </td>
                                </tr>
                            ) : (
                                <tr key={office.id}>
                                    <td>{office.officeNumber}</td>
                                    <td>{office.name}</td>
                                    <td className="office-actions-cell">
                                        <button type="button" className="office-button office-button-small"
                                            onClick={() => startEdit(office)} disabled={busyId !== null}>
                                            Update
                                        </button>
                                        <button type="button" className="office-button office-button-small office-button-delete"
                                            onClick={() => handleDelete(office)} disabled={busyId !== null}>
                                            {busyId === office.id ? "Deleting..." : "Delete"}
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </section>
        </main>
    </div>
  )
}

export default OfficeList
