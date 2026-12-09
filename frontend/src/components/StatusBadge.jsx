import { STATUS_LABELS } from '../api.js';

export default function StatusBadge({ status }) {
  return <span className={'badge ' + status}>{STATUS_LABELS[status]}</span>;
}
