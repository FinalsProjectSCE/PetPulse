import React, { useEffect, useRef, useState } from "react";
import { apiFetch } from "../lib/api";
import { showDate } from "../lib/petAge";
import { notifyRecordsChanged } from "../lib/recordsChanged";
import { formatChange, overallChange, sortEntries, withChanges } from "../lib/weights";
import { canEdit } from "../lib/sharing";
import RecordSection from "./RecordSection";
import WeightChart from "./WeightChart";
import WeightForm from "./WeightForm";
import { EmptyState } from "../ui/PetRecordCards";
import { IconChart } from "../ui/Icons";

/**
 * The Weight section of a pet's page: summary, chart and history, add / edit / delete.
 * `onWeightChanged(kg)` tells the page the pet's current weight (the newest measurement) after a change.
 */
export default function WeightPanel({ pet, onWeightChanged }) {
  const [entries, setEntries] = useState(null); // null while loading
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(null); // null | {} (new) | { entry }
  const [toDelete, setToDelete] = useState(null);
  const [deleteError, setDeleteError] = useState("");
  const dialogRef = useRef(null);
  const cancelRef = useRef(null);
  const listUrl = `/pets/${pet.id}/weights/`;

  function load() {
    return apiFetch(listUrl)
      .then((data) => {
        setEntries(data);
        setError("");
        return data;
      })
      .catch((err) => setError(err.message));
  }

  useEffect(() => {
    load();
  }, [pet.id]);

  /** After a change: reload, pass the newest weight up so the pet header follows, and refresh the open medical file. */
  async function reload() {
    notifyRecordsChanged(pet.id); // PET-19: the open medical file reloads
    const data = await load();
    if (data?.length) onWeightChanged(sortEntries(data)[0].weight_kg);
  }

  function askToDelete(entry) {
    setToDelete(entry);
    setDeleteError("");
    dialogRef.current.showModal();
    cancelRef.current.focus(); // safe default: Enter must not delete
  }

  async function handleDelete() {
    try {
      await apiFetch(`${listUrl}${toDelete.id}/`, { method: "DELETE" });
      dialogRef.current.close();
      await reload();
    } catch (err) {
      setDeleteError(err.message); // e.g. the pet's only measurement
    }
  }

  const rows = withChanges(entries ?? []);
  const overall = overallChange(entries ?? []);
  const oldest = rows[rows.length - 1];

  return (
    <RecordSection
      id="weight"
      title="Weight"
      action={
        !editing && canEdit(pet) && (
          <button type="button" className="btn-line btn-small" onClick={() => setEditing({})}>
            Add
          </button>
        )
      }
    >
      {error && <div className="error-alert" role="alert">{error}</div>}

      {editing ? (
        <WeightForm
          pet={pet}
          entry={editing.entry ?? null}
          onCancel={() => setEditing(null)}
          onSaved={async () => {
            await reload();
            setEditing(null);
          }}
        />
      ) : entries && rows.length === 0 ? (
        <EmptyState
          icon={IconChart}
          title="No weight measurements yet"
          body={`Log ${pet.name}’s first weigh-in to start tracking their healthy growth curve.`}
          action={
            canEdit(pet) && (
              <button type="button" className="btn-3d btn-inline" onClick={() => setEditing({})}>
                Add weight
              </button>
            )
          }
        />
      ) : (
        rows.length > 0 && (
          <>
            <div className="ppp-kpi-strip" aria-label="Weight summary">
              <div className="ppp-kpi-tile is-primary">
                <span className="ppp-kpi-label">Current weight</span>
                <strong className="ppp-kpi-value">{Number(rows[0].weight_kg)}&nbsp;kg</strong>
                <span className="ppp-kpi-sub">Measured {showDate(rows[0].measured_on)}</span>
              </div>

              <div className="ppp-kpi-tile">
                <span className="ppp-kpi-label">Overall trend</span>
                {overall ? (
                  <>
                    <strong className={`ppp-kpi-value ${overall.kg > 0 ? "is-up" : overall.kg < 0 ? "is-down" : ""}`}>
                      {formatChange(overall.kg)}
                    </strong>
                    <span className="ppp-kpi-sub">
                      {overall.kg !== 0 ? `${overall.percent > 0 ? "+" : "−"}${Math.abs(overall.percent)}% · ` : ""}
                      since {showDate(oldest.measured_on)}
                    </span>
                  </>
                ) : (
                  <>
                    <strong className="ppp-kpi-value">Baseline</strong>
                    <span className="ppp-kpi-sub">Add a second weigh-in to see trend</span>
                  </>
                )}
              </div>

              <div className="ppp-kpi-tile">
                <span className="ppp-kpi-label">Weighings logged</span>
                <strong className="ppp-kpi-value">{rows.length}</strong>
                <span className="ppp-kpi-sub">
                  {rows[0].change !== null ? `Last change ${formatChange(rows[0].change)}` : "First entry recorded"}
                </span>
              </div>
            </div>

            {rows.length > 1 && <WeightChart entries={rows} />}

            <h4 className="care-subtitle">Measurement ledger</h4>
            <ul className="ppp-weight-ledger">
              {rows.map((entry) => {
                const deltaTone =
                  entry.change == null ? "is-base" : entry.change > 0 ? "is-up" : entry.change < 0 ? "is-down" : "is-flat";
                return (
                  <li key={entry.id} className="ppp-weight-row">
                    <time className="ppp-weight-date" dateTime={entry.measured_on}>
                      {showDate(entry.measured_on)}
                    </time>
                    <strong className="ppp-weight-kg">{Number(entry.weight_kg)}&nbsp;kg</strong>
                    <span className={`ppp-weight-delta ${deltaTone}`}>
                      {entry.change !== null ? formatChange(entry.change) : "Baseline"}
                    </span>
                    <span className="ppp-weight-note">{entry.notes || ""}</span>
                    {canEdit(pet) && entry.mine && (
                      <div className="ppp-card-actions">
                        <button type="button" className="btn-line btn-small" onClick={() => setEditing({ entry })}
                          aria-label={`Edit the measurement on ${showDate(entry.measured_on)}`}>
                          Edit
                        </button>
                        <button type="button" className="btn-line btn-line-danger btn-small" onClick={() => askToDelete(entry)}
                          aria-label={`Delete the measurement on ${showDate(entry.measured_on)}`}>
                          Delete
                        </button>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </>
        )
      )}

      <dialog ref={dialogRef} className="pet-dialog" aria-labelledby="weight-delete-title">
        <h3 id="weight-delete-title">Delete this measurement?</h3>
        <p>
          {toDelete && `${Number(toDelete.weight_kg)} kg on ${showDate(toDelete.measured_on)}`} will be removed for good.
        </p>
        {deleteError && <div className="error-alert" role="alert">{deleteError}</div>}
        <div className="form-actions">
          <button type="button" className="btn-3d btn-inline btn-danger" onClick={handleDelete}>
            Delete measurement
          </button>
          <button type="button" className="btn-line" onClick={() => dialogRef.current.close()} ref={cancelRef}>
            Cancel
          </button>
        </div>
      </dialog>
    </RecordSection>
  );
}
