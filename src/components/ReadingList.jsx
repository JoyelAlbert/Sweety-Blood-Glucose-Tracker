import { Link } from 'react-router-dom'

export function ReadingList({ readings, onDelete, deletingId, showActions = true }) {
  if (readings.length === 0) {
    return <div className="empty-state"><h3>No readings yet</h3><p>Add a reading to start building your history.</p></div>
  }
  return (
    <div className="table-wrap">
      <table>
        <thead><tr><th>Date</th><th>Time slot</th><th>Glucose</th>{showActions && <th><span className="sr-only">Actions</span></th>}</tr></thead>
        <tbody>{readings.map((reading) => (
          <tr key={reading.id}>
            <td>{reading.readingDate}</td>
            <td>{reading.timeSlot}</td>
            <td><strong>{reading.glucoseMgDl}</strong> mg/dL</td>
            {showActions && <td className="row-actions">
              <Link className="text-button" to={`/readings/${reading.id}/edit`}>Edit</Link>
              <button className="text-button danger-text" type="button" disabled={deletingId === reading.id} onClick={() => onDelete(reading)}>
                {deletingId === reading.id ? 'Deleting…' : 'Delete'}
              </button>
            </td>}
          </tr>
        ))}</tbody>
      </table>
    </div>
  )
}
