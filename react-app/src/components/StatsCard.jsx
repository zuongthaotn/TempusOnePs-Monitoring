export default function StatsCard({ title, value, icon, iconBg, growthIcon, growthColor }) {
    return (
        <div className="bg-gray-900 border border-gray-800 rounded shadow p-2">
            <div className="flex flex-row items-center">
                <div className="flex-shrink pr-4">
                    <div className={`rounded p-3 ${iconBg}`}><i className={`${icon} fa-2x fa-fw fa-inverse`}></i></div>
                </div>
                <div className="flex-1 text-right md:text-center">
                    <h5 className="font-bold uppercase text-gray-400">{title}</h5>
                    <h3 className="font-bold text-3xl text-gray-600">
                        {value} {growthIcon && <span className={growthColor}><i className={growthIcon}></i></span>}
                    </h3>
                </div>
            </div>
        </div>
    );
}