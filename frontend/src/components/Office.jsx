import { useEffect, useRef, useState } from 'react'
import { saveOffice, getFreeOffices, deleteOffice } from '../api/clinicApi'
import './OfficeForm.css'

// Kigali Clinic OfficeController endpoints used here:
//   POST   /api/office/save   body { name, officeNumber }
//   GET    /api/office/free   (offices not assigned to any doctor; used for the
//                              table and to find an office's id by its number)
//   DELETE /api/office/{id}
const MAX_INT = 2147483647 // officeNumber is a Java int

function isValidNumber(value) {
    const number = Number(value);
    return value !== "" && Number.isInteger(number) && number > 0 && number <= MAX_INT;
}

function Office() {

    // Save section
    const [officeName, setOfficeName] = useState("");
    const [officeNumber, setOfficeNumber] = useState("");
    const [saveError, setSaveError] = useState("");
    const [saving, setSaving] = useState(false);

    // Delete section
    const [deleteNumber, setDeleteNumber] = useState("");
    const [deleteError, setDeleteError] = useState("");
    const [deleting, setDeleting] = useState(false);

    // Office list
    const [offices, setOffices] = useState([]);
    const [listError, setListError] = useState("");
    const [listLoaded, setListLoaded] = useState(false);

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
        return list;
    }

    function applyListError(err) {
        setOffices([]); // never show stale data after a failure
        setListError(err.message);
        setListLoaded(true);
    }

    function refreshOffices() {
        return getFreeOffices().then(applyOffices, applyListError);
    }

    useEffect(() => {
        getFreeOffices().then(applyOffices, applyListError);
    }, []);

    async function handleSave() {
        if (saving) return;
        if (!officeName.trim() || !isValidNumber(officeNumber)) {
            setSaveError("Please enter an office name and a whole office number greater than 0.");
            return;
        }

        const number = Number(officeNumber);
        setSaving(true);
        setSaveError("");
        try {
            await saveOffice({ name: officeName.trim(), officeNumber: number });
            setOfficeName("");
            setOfficeNumber("");
            showNotice("Office saved successfully!");
            refreshOffices();
        } catch (err) {
            // A duplicate office number breaks the database's unique rule,
            // which the backend currently reports as HTTP 500.
            setSaveError(err.status === 500
                ? "Could not save the office. Office number " + number + " may already exist."
                : "Could not save the office: " + err.message);
        } finally {
            setSaving(false);
        }
    }

    async function handleDelete() {
        if (deleting) return;
        if (!isValidNumber(deleteNumber)) {
            setDeleteError("Please enter a whole office number greater than 0.");
            return;
        }

        const number = Number(deleteNumber);
        setDeleting(true);
        setDeleteError("");
        try {
            // The backend deletes by id, so look up the id for this office number
            // in the latest list of unassigned offices.
            const latest = applyOffices(await getFreeOffices());
            const office = latest.find((o) => o.officeNumber === number);
            if (!office) {
                setDeleteError("Office " + number + " is assigned to a doctor or does not exist.");
                return;
            }
            if (!window.confirm(`Delete office ${office.officeNumber} - ${office.name}?`)) return;

            await deleteOffice(office.id);
            setDeleteNumber("");
            showNotice("Office deleted successfully!");
            refreshOffices();
        } catch (err) {
            // An office still assigned to a doctor is protected by the database
            // (foreign key), which the backend reports as HTTP 500.
            setDeleteError(err.status === 500
                ? "Could not delete office " + number + ". It may still be assigned to a doctor."
                : "Could not delete the office: " + err.message);
        } finally {
            setDeleting(false);
        }
    }

  return (
    <div className="office-page">
        {notice && <div className="office-notice" role="status">{notice}</div>}

        <main className="office-container">
            <h1 className="office-title">Office</h1>

            <section className="office-section">
                <h2 className="office-heading">SAVE OFFICE</h2>
                <div className="office-field">
                    <label htmlFor="office-name">Office Name</label>
                    <input id="office-name" type="text" maxLength={255}
                        placeholder="Enter office name"
                        value={officeName}
                        onChange={e => setOfficeName(e.target.value)} />
                </div>
                <div className="office-field">
                    <label htmlFor="office-number">Office Number</label>
                    <input id="office-number" type="number" min="1"
                        placeholder="Enter office number"
                        value={officeNumber}
                        onChange={e => setOfficeNumber(e.target.value)} />
                </div>
                <div className="office-actions">
                    <button type="button" className="office-button" onClick={handleSave} disabled={saving}>
                        {saving ? "SAVING..." : "SAVE"}
                    </button>
                </div>
                {saveError && <p className="office-error" role="alert">{saveError}</p>}
            </section>

            <section className="office-section">
                <h2 className="office-heading">DELETE OFFICE</h2>
                <div className="office-field">
                    <label htmlFor="delete-number">Office Number</label>
                    <input id="delete-number" type="number" min="1"
                        placeholder="Enter office number"
                        value={deleteNumber}
                        onChange={e => setDeleteNumber(e.target.value)} />
                </div>
                <div className="office-actions">
                    <button type="button" className="office-button office-button-delete" onClick={handleDelete} disabled={deleting}>
                        {deleting ? "DELETING..." : "DELETE"}
                    </button>
                </div>
                {deleteError && <p className="office-error" role="alert">{deleteError}</p>}
            </section>

            <section className="office-section">
                <h2 className="office-heading">OFFICES</h2>
                {!listLoaded && <p className="office-muted">Loading offices...</p>}
                {listError && <p className="office-error" role="alert">Could not load offices: {listError}</p>}
                {listLoaded && !listError && offices.length === 0 && (
                    <p className="office-muted">No offices have been registered yet.</p>
                )}
                {offices.length > 0 && (
                    <table className="office-table">
                        <thead>
                            <tr><th>Office Number</th><th>Office Name</th></tr>
                        </thead>
                        <tbody>
                            {offices.map((office) => (
                                <tr key={office.id}>
                                    <td>{office.officeNumber}</td>
                                    <td>{office.name}</td>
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

export default Office
