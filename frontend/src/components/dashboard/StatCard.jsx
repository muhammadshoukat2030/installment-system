export default function StatCard({ label, value, icon: Icon, tone = 'default' }) {
  const tones = {
    default: 'text-gray-900 dark:text-gray-100',
    good: 'text-green-600 dark:text-green-400',
    bad: 'text-red-600 dark:text-red-400',
    warn: 'text-orange-600 dark:text-orange-400',
  };
  return (
    <div className="card flex items-center justify-between">
      <div>
        <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">{label}</p>
        <p className={`text-xl font-semibold ${tones[tone]}`}>{value}</p>
      </div>
      {Icon && <Icon className="w-8 h-8 text-primary-500 opacity-70" />}
    </div>
  );
}
