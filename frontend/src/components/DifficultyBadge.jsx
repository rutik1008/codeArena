export default function DifficultyBadge({ level }) {
    const key = (level || '').toLowerCase();
    const label = level ? level.charAt(0).toUpperCase() + level.slice(1) : '';
    return <span className={`badge badge-${key}`}>{label}</span>;
}
