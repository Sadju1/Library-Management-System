import { useEffect, useState } from 'react'
import LibraryButton from './LibraryButton'
import { getPatients, formatDate } from '../api/clinicApi'

function LibraryHeader() {
  const libraryHeader = "LIBRARY MANAGEMENT SYSTEM";

  // Patients come from GET /api/patients/all (Kigali Clinic backend).
  const [patients, setPatients] = useState([]);
  const [status, setStatus] = useState("loading"); // "loading" | "success" | "error"
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    getPatients({ signal: controller.signal })
      .then((data) => {
        setPatients(Array.isArray(data) ? data : []);
        setStatus("success");
      })
      .catch((err) => {
        if (controller.signal.aborted) return; // request was cancelled on unmount
        setPatients([]); // never show stale or mock data after a failure
        setErrorMessage(err.message);
        setStatus("error");
      });

    // Cancel the request if the component unmounts first.
    return () => controller.abort();
  }, []);

  return (
    <div>
      <div>
        <h1>{libraryHeader}</h1>
      </div>
      <div><p>This is the library management system.</p></div>
      <div><h2>The list of registered patients</h2></div>
      <div>
        {status === "loading" && <p>Loading patients...</p>}

        {status === "error" && (
          <p role="alert" style={{ color: "crimson" }}>
            Could not load patients: {errorMessage}
          </p>
        )}

        {status === "success" && patients.length === 0 && (
          <p>No patients have been registered yet.</p>
        )}

        {status === "success" && patients.length > 0 && (
          <>
            <ul>
              {patients.map((patient) => (
                <li key={patient.id}>
                  {patient.ssNumber} - {patient.firstName} {patient.lastName} - born {formatDate(patient.dateOfBirth)}
                </li>
              ))}
            </ul>
            <div>
              The total number of registered patients is {patients.length}
            </div>
          </>
        )}
      </div>
      <LibraryButton />
    </div>
  )
}

export default LibraryHeader
